import { prisma, Pharmacy, InventoryItem, findNearbyPharmaciesWithStock, NearbyPharmacyRow } from '@medifind/db';
import {
  NearbyPharmaciesQuery,
  RegisterPharmacyDto,
  StockStatus,
  UpdateInventoryItemDto,
  VerifyStatus,
} from '@medifind/shared';

export class PharmaciesRepository {
  async createPharmacy(
    data: RegisterPharmacyDto,
    ownerUserId: string
  ): Promise<Pharmacy> {
    return prisma.$transaction(async (tx) => {
      const pharmacy = await tx.pharmacy.create({
        data: {
          name: data.name,
          kind: data.kind as any,
          addressLine: data.addressLine,
          pincode: data.pincode,
          district: data.district,
          state: data.state,
          phone: data.phone,
          drugLicenceNo: data.drugLicenceNo,
          verifyStatus: VerifyStatus.PENDING,
          openingHours: data.openingHours as any,
          members: {
            create: {
              userId: ownerUserId,
              memberRole: 'OWNER',
            },
          },
        },
      });

      await tx.$executeRaw`
        UPDATE pharmacies
        SET location = ST_SetSRID(ST_MakePoint(${data.lng}, ${data.lat}), 4326)::geography
        WHERE id = ${pharmacy.id}::uuid
      `;

      return pharmacy;
    });
  }

  async findNearby(query: NearbyPharmaciesQuery): Promise<NearbyPharmacyRow[]> {
    return findNearbyPharmaciesWithStock(prisma, {
      medicineId: query.medicineId,
      lat: query.lat,
      lng: query.lng,
      radiusMeters: query.radius_m,
      inStockOnly: query.inStockOnly,
      limit: query.limit,
    });
  }

  async findById(id: string) {
    return prisma.pharmacy.findUnique({
      where: { id },
      include: {
        members: true,
      },
    });
  }

  async getInventory(pharmacyId: string) {
    return prisma.inventoryItem.findMany({
      where: { pharmacyId },
      include: {
        medicine: {
          include: {
            dosageForm: true,
            manufacturer: true,
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async upsertInventoryItem(
    pharmacyId: string,
    medicineId: string,
    data: UpdateInventoryItemDto,
    userId: string
  ): Promise<InventoryItem> {
    return prisma.inventoryItem.upsert({
      where: {
        pharmacyId_medicineId: {
          pharmacyId,
          medicineId,
        },
      },
      update: {
        status: data.status as any,
        quantity: data.quantity,
        pricePaise: data.pricePaise,
        lastConfirmedAt: new Date(),
        updatedBy: userId,
      },
      create: {
        pharmacyId,
        medicineId,
        status: data.status as any,
        quantity: data.quantity,
        pricePaise: data.pricePaise,
        lastConfirmedAt: new Date(),
        updatedBy: userId,
      },
    });
  }
}

export const pharmaciesRepository = new PharmaciesRepository();
