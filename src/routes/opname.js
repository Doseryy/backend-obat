const router = require('express').Router();
const prisma = require('../lib/prisma');
const { adminOnly } = require('../middleware/auth');
const { httpError } = require('../lib/utils');

// Stock opname. Body: { catatan (alasan), items:[{batchId, stokFisik}] }
router.post('/', adminOnly, async (req, res) => {
  const { items, catatan } = req.body || {};
  if (!Array.isArray(items) || !items.length) throw httpError(400, 'Tidak ada item penyesuaian');
  for (const it of items) {
    if (!Number.isInteger(+it.stokFisik) || +it.stokFisik < 0) throw httpError(400, 'Stok fisik harus bilangan bulat >= 0');
  }

  const result = await prisma.$transaction(async (tx) => {
    const trx = await tx.transaction.create({ data: { userId: req.user.id, tipe: 'PENYESUAIAN', catatan: catatan || 'Stock opname' } });
    let diubah = 0;
    for (const it of items) {
      const b = await tx.medicineBatch.findUnique({ where: { id: +it.batchId } });
      if (!b) throw httpError(404, `Batch id ${it.batchId} tidak ditemukan`);
      const delta = +it.stokFisik - b.stok;
      if (delta === 0) continue;
      await tx.medicineBatch.update({ where: { id: b.id }, data: { stok: +it.stokFisik } });
      await tx.transactionDetail.create({ data: { transactionId: trx.id, batchId: b.id, jumlah: delta } });
      diubah++;
    }
    if (diubah === 0) throw httpError(400, 'Tidak ada selisih stok untuk disesuaikan');
    return { id: trx.id, diubah };
  });

  res.status(201).json(result);
});

module.exports = router;
