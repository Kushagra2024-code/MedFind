import {
  computeFreshnessBand,
  NearbyPharmaciesQuery,
  PharmacyNearbyItem,
  RegisterPharmacyDto,
  UpdateInventoryItemDto,
  UserRole,
} from '@medifind/shared';
import { AppError } from '../../middleware/errorHandler.js';
import { auditService } from '../audit/audit.service.js';
import { medicinesService } from '../medicines/medicines.service.js';
import { pharmaciesRepository } from './pharmacies.repository.js';

export class PharmaciesService {
  async registerPharmacy(dto: RegisterPharmacyDto, userId: string, ipAddress?: string) {
    const pharmacy = await pharmaciesRepository.createPharmacy(dto, userId);

    await auditService.logAction({
      actorId: userId,
      actorRole: UserRole.PHARMACY_OWNER,
      action: 'PHARMACY_REGISTERED',
      entity: 'pharmacies',
      entityId: pharmacy.id,
      after: { name: pharmacy.name, drugLicenceNo: pharmacy.drugLicenceNo },
      ipAddress,
    });

    return pharmacy;
  }

  async getNearby(query: NearbyPharmaciesQuery): Promise<PharmacyNearbyItem[]> {
    const rows = await pharmaciesRepository.findNearby(query);

    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      kind: r.kind,
      addressLine: r.address_line,
      pincode: r.pincode,
      district: r.district,
      state: r.state,
      phone: r.phone,
      lat: r.lat,
      lng: r.lng,
      distanceMeters: r.distance_meters,
      drugLicenceNo: r.drug_licence_no,
      verifyStatus: r.verify_status,
      stockStatus: r.stock_status,
      quantity: r.quantity,
      pricePaise: r.price_paise,
      lastConfirmedAt: r.last_confirmed_at ? r.last_confirmed_at.toISOString() : null,
      freshnessBand: computeFreshnessBand(r.last_confirmed_at),
      openingHours: r.opening_hours,
      isPartner: r.is_partner,
    }));
  }

  async getInventory(pharmacyId: string) {
    const items = await pharmaciesRepository.getInventory(pharmacyId);
    return items.map((i) => ({
      id: i.id,
      pharmacyId: i.pharmacyId,
      medicineId: i.medicineId,
      status: i.status,
      quantity: i.quantity,
      pricePaise: i.pricePaise,
      lastConfirmedAt: i.lastConfirmedAt.toISOString(),
      freshnessBand: computeFreshnessBand(i.lastConfirmedAt),
      medicine: {
        id: i.medicine.id,
        brandName: i.medicine.brandName,
        dosageFormName: i.medicine.dosageForm.name,
        mrpPaise: i.medicine.mrpPaise,
      },
    }));
  }

  async updateInventoryItem(
    pharmacyId: string,
    medicineId: string,
    dto: UpdateInventoryItemDto,
    userId: string,
    userRole: UserRole,
    ipAddress?: string
  ) {
    // Zero Ambiguity Rule: Store reported price cannot exceed known MRP
    const medicine = await medicinesService.getDetail(medicineId);
    if (medicine.mrpPaise && dto.pricePaise && dto.pricePaise > medicine.mrpPaise) {
      throw new AppError(
        `Store price (₹${(dto.pricePaise / 100).toFixed(2)}) cannot exceed official published MRP (₹${(medicine.mrpPaise / 100).toFixed(2)})`,
        400
      );
    }

    const item = await pharmaciesRepository.upsertInventoryItem(
      pharmacyId,
      medicineId,
      dto,
      userId
    );

    await auditService.logAction({
      actorId: userId,
      actorRole: userRole,
      action: 'INVENTORY_ITEM_UPDATED',
      entity: 'inventory_items',
      entityId: item.id,
      after: {
        pharmacyId,
        medicineId,
        status: item.status,
        pricePaise: item.pricePaise,
        quantity: item.quantity,
      },
      ipAddress,
    });

    return item;
  }
}

export const pharmaciesService = new PharmaciesService();
