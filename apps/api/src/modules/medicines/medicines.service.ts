import { extractIntent } from '@medifind/ai';
import { prisma } from '@medifind/db';
import {
  InputMode,
  MedicineDetail,
  MedicineSearchItem,
  SearchMedicineQuery,
} from '@medifind/shared';
import { AppError } from '../../middleware/errorHandler.js';
import { medicinesRepository } from './medicines.repository.js';

export class MedicinesService {
  async search(query: SearchMedicineQuery, userId?: string): Promise<{ items: MedicineSearchItem[]; total: number }> {
    let searchTerm = query.q.trim();

    // Only invoke AI intent parsing for voice queries or long conversational phrases (5+ words)
    if (query.input_mode === InputMode.VOICE || searchTerm.split(/\s+/).length >= 5) {
      try {
        const intentResult = await extractIntent(searchTerm);
        if (intentResult.entities.medicineName) {
          searchTerm = intentResult.entities.medicineName;
        }
      } catch {
        // Continue with raw term
      }
    }

    const offset = (query.page - 1) * query.limit;
    const rows = await medicinesRepository.searchByTrigram(searchTerm, query.limit, offset);

    const medicineIds = rows.map((r) => r.id);
    const compositions =
      medicineIds.length > 0
        ? await prisma.medicineComposition.findMany({
            where: { medicineId: { in: medicineIds } },
            include: { ingredient: true },
          })
        : [];

    const compMap = new Map<string, { ingredientName: string; strengthValue: string; strengthUnit: string }[]>();
    for (const comp of compositions) {
      const list = compMap.get(comp.medicineId) || [];
      list.push({
        ingredientName: comp.ingredient.innName,
        strengthValue: comp.strengthValue.toString(),
        strengthUnit: comp.strengthUnit,
      });
      compMap.set(comp.medicineId, list);
    }

    const items: MedicineSearchItem[] = rows.map((r) => ({
      id: r.id,
      brandName: r.brand_name,
      isGeneric: r.is_generic,
      manufacturerName: r.manufacturer_name,
      dosageFormName: r.dosage_form_name,
      formClass: r.form_class,
      releaseProfile: r.release_profile,
      route: r.route,
      mrpPaise: r.mrp_paise,
      pmbjpDrugCode: r.pmbjp_drug_code,
      compositions: compMap.get(r.id) || [],
      similarityScore: r.sim,
    }));

    const total = rows.length > 0 ? Number(rows[0].total_count ?? items.length) : 0;

    // Non-blocking demand analytics log
    void medicinesRepository
      .logSearch({
        qNorm: searchTerm.toLowerCase(),
        inputMode: query.input_mode,
        resolvedMedicineId: items[0]?.id,
        resultCount: total,
        lang: query.lang,
        userId,
      })
      .catch(() => {
        // Ignore analytics logging errors on search hot path
      });

    return {
      items,
      total,
    };
  }

  async getDetail(id: string): Promise<MedicineDetail> {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
      throw new AppError('Medicine not found', 404);
    }

    const med = await medicinesRepository.findById(id);
    if (!med) {
      throw new AppError('Medicine not found', 404);
    }

    return {
      id: med.id,
      brandName: med.brandName,
      isGeneric: med.isGeneric,
      manufacturerId: med.manufacturerId,
      manufacturerName: med.manufacturer?.name ?? null,
      dosageFormId: med.dosageFormId,
      dosageFormName: med.dosageForm.name,
      formClass: med.dosageForm.formClass,
      releaseProfile: med.releaseProfile as any,
      route: med.route as any,
      packSize: med.packSize,
      packUnit: med.packUnit,
      mrpPaise: med.mrpPaise,
      pmbjpDrugCode: med.pmbjpDrugCode,
      equivalenceKey: med.equivalenceKey,
      classId: med.classId,
      dataStatus: med.dataStatus as any,
      compositions: med.compositions.map((c) => ({
        ingredientId: c.ingredientId,
        ingredientName: c.ingredient.innName,
        saltFormId: c.saltFormId,
        saltName: c.saltForm?.name ?? null,
        saltUnknown: c.saltUnknown,
        strengthValue: c.strengthValue.toString(),
        strengthUnit: c.strengthUnit,
        perBasis: c.perBasis as any,
        expressedAs: c.expressedAs as any,
      })),
    };
  }
}

export const medicinesService = new MedicinesService();
