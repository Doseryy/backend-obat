const router = require('express').Router();
const prisma = require('../lib/prisma');
const { httpError, posInt, startOfToday } = require('../lib/utils');

// Barang keluar / penjualan dengan FEFO. Body: { catatan, items:[{medicineId,jumlah}] }
// Admin & Staff boleh. Batch kadaluarsa otomatis dilewati.
router.post('/', async (req, res) => {
  const { items, catatan } = req.body || {};
  if (!Array.isArray(items) || !items.length) throw httpError(400, 'Keranjang kosong');

  // gabungkan item obat yang sama agar pengecekan stok akurat
  const merged = new Map();
  for (const it of items) {
    const id = +it.medicineId;
    merged.set(id, (merged.get(id) || 0) + posInt(it.jumlah));
  }

  const today = startOfToday();
  const result = await prisma.$transaction(async (tx) => {
    const trx = await tx.transaction.create({ data: { userId: req.user.id, tipe: 'KELUAR', catatan: catatan || null } });
    let total = 0;
    const alokasi = [];

    for (const [medicineId, qty] of merged) {
      const med = await tx.medicine.findUnique({ where: { id: medicineId } });
      if (!med || !med.aktif) throw httpError(404, `Obat id ${medicineId} tidak ditemukan`);

      const batches = await tx.medicineBatch.findMany({
        where: { medicineId, stok: { gt: 0 }, tanggalKadaluarsa: { gte: today } },
        orderBy: [{ tanggalKadaluarsa: 'asc' }, { id: 'asc' }], // FEFO
      });

      let need = qty;
      for (const b of batches) {
        if (need === 0) break;
        const take = Math.min(b.stok, need);
        // guard anti race-condition: hanya potong bila stok masih cukup
        const upd = await tx.medicineBatch.updateMany({ where: { id: b.id, stok: { gte: take } }, data: { stok: { decrement: take } } });
        if (upd.count === 0) throw httpError(409, 'Stok baru saja berubah, silakan coba lagi');
        await tx.transactionDetail.create({ data: { transactionId: trx.id, batchId: b.id, jumlah: take, hargaSatuan: med.hargaJual } });
        total += take * Number(med.hargaJual);
        alokasi.push({ obat: med.nama, batch: b.batchNumber, jumlah: take });
        need -= take;
      }
      if (need > 0) throw httpError(409, `Stok ${med.nama} tidak cukup (kurang ${need}, batch kadaluarsa tidak dihitung)`);
    }
    return { id: trx.id, total, alokasi };
  }, { timeout: 20000 });

  res.status(201).json(result);
});

module.exports = router;
