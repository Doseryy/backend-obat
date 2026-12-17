const router = require('express').Router();
const prisma = require('../lib/prisma');
const { adminOnly } = require('../middleware/auth');
const { httpError, parseDate, posInt, startOfToday } = require('../lib/utils');

// Barang masuk dari supplier. Body: { catatan, items:[{medicineId,batchNumber,tanggalKadaluarsa,jumlah,hargaBeli?}] }
router.post('/', adminOnly, async (req, res) => {
  const { items, catatan } = req.body || {};
  if (!Array.isArray(items) || !items.length) throw httpError(400, 'Item barang masuk kosong');

  const today = startOfToday();
  const parsed = items.map((it) => {
    const exp = parseDate(it.tanggalKadaluarsa);
    if (exp < today) throw httpError(400, 'Tanggal kadaluarsa tidak boleh sudah lewat');
    if (!it.batchNumber || !String(it.batchNumber).trim()) throw httpError(400, 'Batch number wajib diisi');
    return { medicineId: +it.medicineId, batchNumber: String(it.batchNumber).trim(), exp, jumlah: posInt(it.jumlah),
             hargaBeli: it.hargaBeli != null && it.hargaBeli !== '' ? Math.max(0, Number(it.hargaBeli)) : null };
  });

  const result = await prisma.$transaction(async (tx) => {
    const trx = await tx.transaction.create({ data: { userId: req.user.id, tipe: 'MASUK', catatan: catatan || null } });
    for (const it of parsed) {
      const med = await tx.medicine.findUnique({ where: { id: it.medicineId } });
      if (!med || !med.aktif) throw httpError(404, `Obat id ${it.medicineId} tidak ditemukan`);
      const batch = await tx.medicineBatch.upsert({
        where: { medicineId_batchNumber_tanggalKadaluarsa: { medicineId: med.id, batchNumber: it.batchNumber, tanggalKadaluarsa: it.exp } },
        update: { stok: { increment: it.jumlah } },
        create: { medicineId: med.id, batchNumber: it.batchNumber, tanggalKadaluarsa: it.exp, stok: it.jumlah },
      });
      await tx.transactionDetail.create({
        data: { transactionId: trx.id, batchId: batch.id, jumlah: it.jumlah, hargaSatuan: it.hargaBeli ?? med.hargaBeli },
      });
      if (it.hargaBeli != null) await tx.medicine.update({ where: { id: med.id }, data: { hargaBeli: it.hargaBeli } });
    }
    return trx;
  }, { timeout: 20000 });

  res.status(201).json({ id: result.id, items: parsed.length });
});

module.exports = router;
