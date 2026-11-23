import { PrismaClient, UserRole, PharmacyKind, VerifyStatus, StockStatus, ReleaseProfile, RouteAdmin, ReviewStatus, PriceSource } from '@prisma/client';

const prisma = new PrismaClient();

export async function seedDemoData() {
  // eslint-disable-next-line no-console
  console.info('🌱 Seeding demo data (clearly labelled [DEMO])...');

  // 1. Demo Admin / Reviewer User
  const reviewer = await prisma.user.upsert({
    where: { email: 'demo.reviewer@medifind.in' },
    update: {},
    create: {
      email: 'demo.reviewer@medifind.in',
      fullName: '[DEMO] Dr. A. Sharma (Licensed Pharmacist)',
      role: UserRole.CLINICAL_REVIEWER,
      passwordHash: '$argon2id$v=19$m=65536,t=3,p=4$demo$demo',
      language: 'en',
    },
  });

  const pharmacyOwner = await prisma.user.upsert({
    where: { email: 'demo.chemist@medifind.in' },
    update: {},
    create: {
      email: 'demo.chemist@medifind.in',
      fullName: '[DEMO] Rajesh Kumar (Metro Chemist)',
      role: UserRole.PHARMACY_OWNER,
      passwordHash: '$argon2id$v=19$m=65536,t=3,p=4$demo$demo',
      language: 'en',
    },
  });

  // 2. Demo Manufacturers
  const mfgCipla = await prisma.manufacturer.upsert({
    where: { name: '[DEMO] Cipla Ltd' },
    update: {},
    create: { name: '[DEMO] Cipla Ltd', country: 'IN', verified: true },
  });

  const mfgMicro = await prisma.manufacturer.upsert({
    where: { name: '[DEMO] Micro Labs Ltd' },
    update: {},
    create: { name: '[DEMO] Micro Labs Ltd', country: 'IN', verified: true },
  });

  const mfgGSK = await prisma.manufacturer.upsert({
    where: { name: '[DEMO] GlaxoSmithKline Pharmaceuticals' },
    update: {},
    create: { name: '[DEMO] GlaxoSmithKline Pharmaceuticals', country: 'IN', verified: true },
  });

  const mfgPmbjp = await prisma.manufacturer.upsert({
    where: { name: '[DEMO] PMBJP (Govt of India)' },
    update: {},
    create: { name: '[DEMO] PMBJP (Govt of India)', country: 'IN', verified: true },
  });

  // 3. Demo Ingredients
  const ingParacetamol = await prisma.ingredient.upsert({
    where: { innName: 'paracetamol' },
    update: {},
    create: { innName: 'paracetamol', atcCode: 'N02BE01' },
  });

  const ingMetformin = await prisma.ingredient.upsert({
    where: { innName: 'metformin' },
    update: {},
    create: { innName: 'metformin', atcCode: 'A10BA02' },
  });

  const ingTelmisartan = await prisma.ingredient.upsert({
    where: { innName: 'telmisartan' },
    update: {},
    create: { innName: 'telmisartan', atcCode: 'C09CA07' },
  });

  // 4. Salt forms
  const saltHcl = await prisma.saltForm.findUniqueOrThrow({ where: { name: 'hydrochloride' } });

  // 5. Dosage forms
  const dfTablet = await prisma.dosageForm.findUniqueOrThrow({ where: { name: 'Tablet' } });

  // 6. Equivalence Class: Paracetamol 650mg Oral Tablet IR
  // Precomputed canonical sha256
  const paracetamol650Key = 'demo_eq_key_paracetamol_650mg_oral_tablet_ir';
  const equivClassPara650 = await prisma.equivalenceClass.upsert({
    where: { equivalenceKey: paracetamol650Key },
    update: { status: ReviewStatus.APPROVED, ruleVersion: 1 },
    create: {
      equivalenceKey: paracetamol650Key,
      status: ReviewStatus.APPROVED,
      ruleVersion: 1,
      approvedBy: reviewer.id,
      approvedAt: new Date(),
      notes: 'Pharmacist-approved Tier A interchangeable class for Paracetamol 650mg IR tablets.',
    },
  });

  // Equivalence Class: Metformin 500mg Oral Tablet IR
  const metformin500Key = 'demo_eq_key_metformin_500mg_oral_tablet_ir';
  const equivClassMet500 = await prisma.equivalenceClass.upsert({
    where: { equivalenceKey: metformin500Key },
    update: { status: ReviewStatus.APPROVED, ruleVersion: 1 },
    create: {
      equivalenceKey: metformin500Key,
      status: ReviewStatus.APPROVED,
      ruleVersion: 1,
      approvedBy: reviewer.id,
      approvedAt: new Date(),
      notes: 'Pharmacist-approved Tier A interchangeable class for Metformin HCl 500mg IR tablets.',
    },
  });

  // 7. Demo Medicines
  // Med 1: Dolo 650
  const medDolo = await prisma.medicine.upsert({
    where: { id: '00000000-0000-0000-0000-000000000001' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000001',
      brandName: 'Dolo 650',
      isGeneric: false,
      manufacturerId: mfgMicro.id,
      dosageFormId: dfTablet.id,
      releaseProfile: ReleaseProfile.IR,
      route: RouteAdmin.ORAL,
      packSize: 15,
      packUnit: 'tablets',
      mrpPaise: 3450, // ₹34.50
      equivalenceKey: paracetamol650Key,
      classId: equivClassPara650.id,
      dataStatus: 'VERIFIED',
      searchText: 'dolo 650 paracetamol micro labs 650mg tablet fever pain',
    },
  });

  await prisma.medicineComposition.upsert({
    where: {
      medicineId_ingredientId: {
        medicineId: medDolo.id,
        ingredientId: ingParacetamol.id,
      },
    },
    update: {},
    create: {
      medicineId: medDolo.id,
      ingredientId: ingParacetamol.id,
      saltFormId: null,
      strengthValue: 650.0,
      strengthUnit: 'mg',
      perBasis: 'PER_UNIT',
      expressedAs: 'BASE',
    },
  });

  // Med 2: Calpol 650
  const medCalpol = await prisma.medicine.upsert({
    where: { id: '00000000-0000-0000-0000-000000000002' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000002',
      brandName: 'Calpol 650',
      isGeneric: false,
      manufacturerId: mfgGSK.id,
      dosageFormId: dfTablet.id,
      releaseProfile: ReleaseProfile.IR,
      route: RouteAdmin.ORAL,
      packSize: 15,
      packUnit: 'tablets',
      mrpPaise: 3380, // ₹33.80
      equivalenceKey: paracetamol650Key,
      classId: equivClassPara650.id,
      dataStatus: 'VERIFIED',
      searchText: 'calpol 650 paracetamol gsk glaxosmithkline 650mg tablet',
    },
  });

  await prisma.medicineComposition.upsert({
    where: {
      medicineId_ingredientId: {
        medicineId: medCalpol.id,
        ingredientId: ingParacetamol.id,
      },
    },
    update: {},
    create: {
      medicineId: medCalpol.id,
      ingredientId: ingParacetamol.id,
      saltFormId: null,
      strengthValue: 650.0,
      strengthUnit: 'mg',
      perBasis: 'PER_UNIT',
      expressedAs: 'BASE',
    },
  });

  // Med 3: PMBJP Paracetamol 650
  const medPmbjpPara = await prisma.medicine.upsert({
    where: { id: '00000000-0000-0000-0000-000000000003' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000003',
      brandName: 'Paracetamol 650 PMBJP',
      isGeneric: true,
      manufacturerId: mfgPmbjp.id,
      dosageFormId: dfTablet.id,
      releaseProfile: ReleaseProfile.IR,
      route: RouteAdmin.ORAL,
      packSize: 10,
      packUnit: 'tablets',
      mrpPaise: 800, // ₹8.00 per 10 tablets!
      pmbjpDrugCode: 'PMBJP-00124',
      equivalenceKey: paracetamol650Key,
      classId: equivClassPara650.id,
      dataStatus: 'VERIFIED',
      searchText: 'paracetamol 650 pmbjp janaushadhi generic 650mg tablet',
    },
  });

  await prisma.medicineComposition.upsert({
    where: {
      medicineId_ingredientId: {
        medicineId: medPmbjpPara.id,
        ingredientId: ingParacetamol.id,
      },
    },
    update: {},
    create: {
      medicineId: medPmbjpPara.id,
      ingredientId: ingParacetamol.id,
      saltFormId: null,
      strengthValue: 650.0,
      strengthUnit: 'mg',
      perBasis: 'PER_UNIT',
      expressedAs: 'BASE',
    },
  });

  // Med 4: Glycomet 500
  const medGlycomet = await prisma.medicine.upsert({
    where: { id: '00000000-0000-0000-0000-000000000004' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000004',
      brandName: 'Glycomet 500',
      isGeneric: false,
      manufacturerId: mfgCipla.id,
      dosageFormId: dfTablet.id,
      releaseProfile: ReleaseProfile.IR,
      route: RouteAdmin.ORAL,
      packSize: 10,
      packUnit: 'tablets',
      mrpPaise: 2400, // ₹24.00
      equivalenceKey: metformin500Key,
      classId: equivClassMet500.id,
      dataStatus: 'VERIFIED',
      searchText: 'glycomet 500 metformin hydrochloride cipla 500mg tablet diabetes',
    },
  });

  await prisma.medicineComposition.upsert({
    where: {
      medicineId_ingredientId: {
        medicineId: medGlycomet.id,
        ingredientId: ingMetformin.id,
      },
    },
    update: {},
    create: {
      medicineId: medGlycomet.id,
      ingredientId: ingMetformin.id,
      saltFormId: saltHcl.id,
      strengthValue: 500.0,
      strengthUnit: 'mg',
      perBasis: 'PER_UNIT',
      expressedAs: 'SALT',
    },
  });

  // Med 5: PMBJP Metformin 500
  const medPmbjpMet = await prisma.medicine.upsert({
    where: { id: '00000000-0000-0000-0000-000000000005' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000005',
      brandName: 'Metformin 500 PMBJP',
      isGeneric: true,
      manufacturerId: mfgPmbjp.id,
      dosageFormId: dfTablet.id,
      releaseProfile: ReleaseProfile.IR,
      route: RouteAdmin.ORAL,
      packSize: 10,
      packUnit: 'tablets',
      mrpPaise: 650, // ₹6.50
      pmbjpDrugCode: 'PMBJP-00210',
      equivalenceKey: metformin500Key,
      classId: equivClassMet500.id,
      dataStatus: 'VERIFIED',
      searchText: 'metformin 500 pmbjp janaushadhi generic hydrochloride 500mg tablet',
    },
  });

  await prisma.medicineComposition.upsert({
    where: {
      medicineId_ingredientId: {
        medicineId: medPmbjpMet.id,
        ingredientId: ingMetformin.id,
      },
    },
    update: {},
    create: {
      medicineId: medPmbjpMet.id,
      ingredientId: ingMetformin.id,
      saltFormId: saltHcl.id,
      strengthValue: 500.0,
      strengthUnit: 'mg',
      perBasis: 'PER_UNIT',
      expressedAs: 'SALT',
    },
  });

  // 8. Demo Pharmacies (Lucknow Pilot Geography)
  // Store 1: Partner Chemist (Hazratganj, Lucknow: 26.8467, 80.9462)
  const pharm1Id = '10000000-0000-0000-0000-000000000001';
  await prisma.pharmacy.upsert({
    where: { id: pharm1Id },
    update: {},
    create: {
      id: pharm1Id,
      kind: PharmacyKind.PARTNER,
      name: '[DEMO] Metro Chemist & Healthcare',
      addressLine: 'Shop 12, Hazratganj Main Market',
      pincode: '226001',
      district: 'Lucknow',
      state: 'Uttar Pradesh',
      phone: '+919876543210',
      drugLicenceNo: 'UP-LUK-2024-DL-1092',
      verifyStatus: VerifyStatus.VERIFIED,
      verifiedAt: new Date(),
      verifiedBy: reviewer.id,
      openingHours: {
        mon: [['08:00', '22:00']],
        tue: [['08:00', '22:00']],
        wed: [['08:00', '22:00']],
        thu: [['08:00', '22:00']],
        fri: [['08:00', '22:00']],
        sat: [['08:00', '22:00']],
        sun: [['09:00', '18:00']],
      },
    },
  });

  // Set PostGIS geography point for pharmacy 1
  await prisma.$executeRawUnsafe(`
    UPDATE pharmacies
    SET location = ST_SetSRID(ST_MakePoint(80.9462, 26.8467), 4326)::geography
    WHERE id = '${pharm1Id}'::uuid
  `);

  await prisma.pharmacyMember.upsert({
    where: {
      pharmacyId_userId: {
        pharmacyId: pharm1Id,
        userId: pharmacyOwner.id,
      },
    },
    update: {},
    create: {
      pharmacyId: pharm1Id,
      userId: pharmacyOwner.id,
      memberRole: 'OWNER',
    },
  });

  // Store 2: Jan Aushadhi Kendra (Gomti Nagar, Lucknow: 26.8520, 80.9920)
  const pharm2Id = '10000000-0000-0000-0000-000000000002';
  await prisma.pharmacy.upsert({
    where: { id: pharm2Id },
    update: {},
    create: {
      id: pharm2Id,
      kind: PharmacyKind.JAN_AUSHADHI_KENDRA,
      name: '[DEMO] Pradhan Mantri Jan Aushadhi Kendra #1084',
      addressLine: 'Near Patrakarpuram Crossing, Gomti Nagar',
      pincode: '226010',
      district: 'Lucknow',
      state: 'Uttar Pradesh',
      phone: '+919876543211',
      drugLicenceNo: 'UP-LUK-JAK-2023-04',
      verifyStatus: VerifyStatus.VERIFIED,
      externalRef: 'JAK-1084-LKO',
      verifiedAt: new Date(),
      verifiedBy: reviewer.id,
      openingHours: {
        mon: [['09:00', '21:00']],
        tue: [['09:00', '21:00']],
        wed: [['09:00', '21:00']],
        thu: [['09:00', '21:00']],
        fri: [['09:00', '21:00']],
        sat: [['09:00', '21:00']],
        sun: [['09:00', '14:00']],
      },
    },
  });

  await prisma.$executeRawUnsafe(`
    UPDATE pharmacies
    SET location = ST_SetSRID(ST_MakePoint(80.9920, 26.8520), 4326)::geography
    WHERE id = '${pharm2Id}'::uuid
  `);

  // 9. Demo Inventory Items
  // Pharmacy 1 stocks Dolo 650 (₹32.00) & Calpol 650 (₹30.00) & Glycomet (₹22.00)
  await prisma.inventoryItem.upsert({
    where: {
      pharmacyId_medicineId: {
        pharmacyId: pharm1Id,
        medicineId: medDolo.id,
      },
    },
    update: {
      status: StockStatus.IN_STOCK,
      quantity: 45,
      pricePaise: 3200,
      lastConfirmedAt: new Date(),
    },
    create: {
      pharmacyId: pharm1Id,
      medicineId: medDolo.id,
      status: StockStatus.IN_STOCK,
      quantity: 45,
      pricePaise: 3200,
      lastConfirmedAt: new Date(),
      updatedBy: pharmacyOwner.id,
    },
  });

  await prisma.inventoryItem.upsert({
    where: {
      pharmacyId_medicineId: {
        pharmacyId: pharm1Id,
        medicineId: medCalpol.id,
      },
    },
    update: {
      status: StockStatus.IN_STOCK,
      quantity: 20,
      pricePaise: 3000,
      lastConfirmedAt: new Date(),
    },
    create: {
      pharmacyId: pharm1Id,
      medicineId: medCalpol.id,
      status: StockStatus.IN_STOCK,
      quantity: 20,
      pricePaise: 3000,
      lastConfirmedAt: new Date(),
      updatedBy: pharmacyOwner.id,
    },
  });

  // Jan Aushadhi Kendra stocks generic Paracetamol 650 (₹8.00) & Metformin 500 (₹6.50)
  await prisma.inventoryItem.upsert({
    where: {
      pharmacyId_medicineId: {
        pharmacyId: pharm2Id,
        medicineId: medPmbjpPara.id,
      },
    },
    update: {
      status: StockStatus.IN_STOCK,
      quantity: 120,
      pricePaise: 800,
      lastConfirmedAt: new Date(),
    },
    create: {
      pharmacyId: pharm2Id,
      medicineId: medPmbjpPara.id,
      status: StockStatus.IN_STOCK,
      quantity: 120,
      pricePaise: 800,
      lastConfirmedAt: new Date(),
    },
  });

  await prisma.inventoryItem.upsert({
    where: {
      pharmacyId_medicineId: {
        pharmacyId: pharm2Id,
        medicineId: medPmbjpMet.id,
      },
    },
    update: {
      status: StockStatus.IN_STOCK,
      quantity: 80,
      pricePaise: 650,
      lastConfirmedAt: new Date(),
    },
    create: {
      pharmacyId: pharm2Id,
      medicineId: medPmbjpMet.id,
      status: StockStatus.IN_STOCK,
      quantity: 80,
      pricePaise: 650,
      lastConfirmedAt: new Date(),
    },
  });

  // 10. Official Prices & Batches
  const pmbjpSource = await prisma.dataSource.findUniqueOrThrow({
    where: { code: 'PMBJP_PRODUCTS' },
  });

  const batch = await prisma.importBatch.create({
    data: {
      sourceId: pmbjpSource.id,
      sourceVersion: 'Demo 2026 Batch',
      rowCount: 2,
      importedBy: reviewer.id,
    },
  });

  await prisma.officialPrice.createMany({
    data: [
      {
        medicineId: medPmbjpPara.id,
        priceKind: PriceSource.PMBJP_CATALOGUE,
        pricePaise: 800,
        perPack: '10 tablets',
        batchId: batch.id,
        isCurrent: true,
      },
      {
        medicineId: medPmbjpMet.id,
        priceKind: PriceSource.PMBJP_CATALOGUE,
        pricePaise: 650,
        perPack: '10 tablets',
        batchId: batch.id,
        isCurrent: true,
      },
    ],
  });

  // eslint-disable-next-line no-console
  console.info('✅ Demo data seeded successfully with clearly labelled [DEMO] tag.');
}

if (process.argv[1]?.endsWith('demo.ts')) {
  seedDemoData()
    .catch((err) => {
      // eslint-disable-next-line no-console
      console.error(err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
