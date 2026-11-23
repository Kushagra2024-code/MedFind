import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function seedReferenceData() {
  // eslint-disable-next-line no-console
  console.info('🌱 Seeding reference data...');

  // 1. Dosage Forms
  const dosageForms = [
    { name: 'Tablet', formClass: 'TABLET', strengthBasis: 'PER_UNIT' },
    { name: 'Film-coated tablet', formClass: 'TABLET', strengthBasis: 'PER_UNIT' },
    { name: 'Dispersible tablet', formClass: 'TABLET', strengthBasis: 'PER_UNIT' },
    { name: 'Sustained-release tablet', formClass: 'TABLET', strengthBasis: 'PER_UNIT' },
    { name: 'Extended-release tablet', formClass: 'TABLET', strengthBasis: 'PER_UNIT' },
    { name: 'Capsule', formClass: 'CAPSULE', strengthBasis: 'PER_UNIT' },
    { name: 'Oral suspension', formClass: 'ORAL_LIQUID', strengthBasis: 'PER_5ML' },
    { name: 'Syrup', formClass: 'ORAL_LIQUID', strengthBasis: 'PER_5ML' },
    { name: 'Oral drops', formClass: 'ORAL_LIQUID', strengthBasis: 'PER_ML' },
    { name: 'Injection', formClass: 'INJECTION', strengthBasis: 'PER_ML' },
    { name: 'Cream', formClass: 'CREAM', strengthBasis: 'PER_GRAM' },
    { name: 'Ointment', formClass: 'OINTMENT', strengthBasis: 'PER_GRAM' },
    { name: 'Eye drops', formClass: 'OPHTHALMIC', strengthBasis: 'PER_ML' },
    { name: 'Nasal spray', formClass: 'NASAL', strengthBasis: 'PER_ML' },
  ];

  for (const df of dosageForms) {
    await prisma.dosageForm.upsert({
      where: { name: df.name },
      update: { formClass: df.formClass, strengthBasis: df.strengthBasis },
      create: df,
    });
  }

  // 2. Salt Forms
  const saltForms = [
    'hydrochloride',
    'besylate',
    'sodium',
    'potassium',
    'succinate',
    'tartrate',
    'maleate',
    'mesylate',
    'fumarate',
    'calcium',
    'phosphate',
    'sulphate',
    'nitrate',
    'acetate',
    'gluconate',
    'anhydrous',
    'monohydrate',
    'hemihydrate',
  ];

  for (const name of saltForms) {
    await prisma.saltForm.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }

  // 3. Data Sources
  const dataSources = [
    {
      code: 'PMBJP_PRODUCTS',
      name: 'Pradhan Mantri Bhartiya Janaushadhi Pariyojana Product Catalogue',
      trustLevel: 'OFFICIAL' as const,
      url: 'https://janaushadhi.gov.in/',
      licenceNote: 'Open Government Data License India (OGDL)',
    },
    {
      code: 'NPPA_CEILING',
      name: 'National Pharmaceutical Pricing Authority Ceiling Prices',
      trustLevel: 'OFFICIAL' as const,
      url: 'https://nppaindia.nic.in/',
      licenceNote: 'Department of Pharmaceuticals, Govt of India',
    },
    {
      code: 'OSM_PHARMACY',
      name: 'OpenStreetMap Pharmacy Directory',
      trustLevel: 'CROWD' as const,
      url: 'https://www.openstreetmap.org/',
      licenceNote: 'Open Database License (ODbL)',
    },
    {
      code: 'PMBJP_KENDRAS',
      name: 'PMBJP Kendra Directory',
      trustLevel: 'OFFICIAL' as const,
      url: 'https://janaushadhi.gov.in/KendraDetails.aspx',
      licenceNote: 'Open Government Data License India (OGDL)',
    },
  ];

  for (const ds of dataSources) {
    await prisma.dataSource.upsert({
      where: { code: ds.code },
      update: { name: ds.name, trustLevel: ds.trustLevel, url: ds.url, licenceNote: ds.licenceNote },
      create: ds,
    });
  }

  // eslint-disable-next-line no-console
  console.info('✅ Reference data seeded successfully.');
}

if (process.argv[1]?.endsWith('ref.ts')) {
  seedReferenceData()
    .catch((err) => {
      // eslint-disable-next-line no-console
      console.error(err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
