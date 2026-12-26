import { Prisma, prisma } from '@medifind/db';
import { InputMode } from '@medifind/shared';

export interface MedicineSearchRow {
  id: string;
  brand_name: string;
  is_generic: boolean;
  release_profile: string;
  route: string;
  pack_size: number | null;
  pack_unit: string | null;
  mrp_paise: number | null;
  pmbjp_drug_code: string | null;
  dosage_form_name: string;
  form_class: string;
  manufacturer_name: string | null;
  sim: number;
  total_count: number;
}

export class MedicinesRepository {
  async searchByTrigram(
    query: string,
    limit = 10,
    offset = 0
  ): Promise<MedicineSearchRow[]> {
    const qClean = query.trim().toLowerCase();
    const ilikePattern = `%${qClean}%`;

    const rawRows = await prisma.$queryRaw<MedicineSearchRow[]>`
      SELECT
        m.id,
        m.brand_name,
        m.is_generic,
        m.release_profile::text,
        m.route::text,
        m.pack_size,
        m.pack_unit,
        m.mrp_paise,
        m.pmbjp_drug_code,
        df.name AS dosage_form_name,
        df.form_class,
        mf.name AS manufacturer_name,
        COALESCE(similarity(lower(m.brand_name), ${qClean}), 0) AS sim,
        COUNT(*) OVER()::integer AS total_count
      FROM medicines m
      JOIN dosage_forms df ON df.id = m.dosage_form_id
      LEFT JOIN manufacturers mf ON mf.id = m.manufacturer_id
      WHERE
        m.deleted_at IS NULL
        AND (
          lower(m.brand_name) % ${qClean}
          OR lower(COALESCE(m.search_text, '')) % ${qClean}
          OR m.brand_name ILIKE ${ilikePattern}
          OR m.search_text ILIKE ${ilikePattern}
        )
      ORDER BY
        sim DESC,
        m.is_generic DESC,
        m.brand_name ASC
      LIMIT ${limit}
      OFFSET ${offset};
    `;

    return rawRows;
  }

  async findById(id: string) {
    return prisma.medicine.findFirst({
      where: { id, deletedAt: null },
      include: {
        dosageForm: true,
        manufacturer: true,
        compositions: {
          include: {
            ingredient: true,
            saltForm: true,
          },
          orderBy: { ingredientId: 'asc' },
        },
        equivalenceClass: true,
      },
    });
  }

  async logSearch(data: {
    qNorm: string;
    inputMode: InputMode;
    resolvedMedicineId?: string;
    resultCount: number;
    lang?: string;
    userId?: string;
  }): Promise<void> {
    await prisma.searchLog.create({
      data: {
        qNorm: data.qNorm,
        inputMode: data.inputMode as any,
        resolvedMedicineId: data.resolvedMedicineId,
        resultCount: data.resultCount,
        lang: data.lang ?? 'en',
        userId: data.userId,
      },
    });
  }
}

export const medicinesRepository = new MedicinesRepository();
