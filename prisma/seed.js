require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

const d = (days) => { const x = new Date(); x.setUTCHours(0, 0, 0, 0); x.setUTCDate(x.getUTCDate() + days); return x; };

async function main() {
  const pw = await bcrypt.hash('admin123', 10);
  const pw2 = await bcrypt.hash('staff123', 10);
  await prisma.user.upsert({ where: { username: 'admin' }, update: {}, create: { nama: 'Apoteker Admin', username: 'admin', password: pw, role: 'ADMIN' } });
  await prisma.user.upsert({ where: { username: 'staff' }, update: {}, create: { nama: 'Petugas Apotek', username: 'staff', password: pw2, role: 'STAFF' } });

  const cats = {};
  for (const n of ['Tablet', 'Kapsul', 'Sirup', 'Salep', 'Injeksi']) cats[n] = await prisma.category.upsert({ where: { nama: n }, update: {}, create: { nama: n } });
  const units = {};
  for (const n of ['Strip', 'Botol', 'Pcs', 'Box', 'Tube']) units[n] = await prisma.unit.upsert({ where: { nama: n }, update: {}, create: { nama: n } });

  const meds = [
    ['MM-0001', 'Paracetamol 500mg', 'Tablet', 'Strip', 2500, 4000, 20, [['PCT-A1', 120, 300], ['PCT-B2', 60, 45]]],
    ['MM-0002', 'Amoxicillin 500mg', 'Kapsul', 'Strip', 6000, 9000, 15, [['AMX-01', 10, 200]]],
    ['MM-0003', 'OBH Sirup 100ml', 'Sirup', 'Botol', 9000, 14000, 10, [['OBH-77', 5, 500]]],
    ['MM-0004', 'Hydrocortisone 1%', 'Salep', 'Tube', 11000, 17000, 5, [['HC-12', 30, 60]]],
  ];
  for (const [kode, nama, cat, unit, beli, jual, min, batches] of meds) {
    const m = await prisma.medicine.upsert({
      where: { kodeObat: kode }, update: {},
      create: { kodeObat: kode, nama, categoryId: cats[cat].id, unitId: units[unit].id, hargaBeli: beli, hargaJual: jual, stokMinimum: min },
    });
    for (const [bn, stok, days] of batches) {
      await prisma.medicineBatch.upsert({
        where: { medicineId_batchNumber_tanggalKadaluarsa: { medicineId: m.id, batchNumber: bn, tanggalKadaluarsa: d(days) } },
        update: {}, create: { medicineId: m.id, batchNumber: bn, stok, tanggalKadaluarsa: d(days) },
      });
    }
  }
  console.log('Seed selesai. Login: admin/admin123 atau staff/staff123');
}
main().finally(() => prisma.$disconnect());
