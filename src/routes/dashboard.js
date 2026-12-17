const router = require('express').Router();
const prisma = require('../lib/prisma');
const { startOfToday } = require('../lib/utils');

router.get('/', async (req, res) => {
  const isAdmin = req.user.role === 'ADMIN';
  const days = parseInt(process.env.EXPIRY_ALERT_DAYS || '90', 10);
  const today = startOfToday();
  const limit = new Date(today); limit.setUTCDate(limit.getUTCDate() + days);

  const meds = await prisma.medicine.findMany({
    where: { aktif: true },
    select: { id: true, nama: true, kodeObat: true, stokMinimum: true, hargaBeli: true,
              batches: { where: { stok: { gt: 0 } }, select: { id: true, batchNumber: true, stok: true, tanggalKadaluarsa: true } } },
  });

  let totalStok = 0, nilaiAset = 0;
  const stokMenipis = [], hampirKadaluarsa = [];
  let sudahKadaluarsa = 0;

  for (const m of meds) {
    let layak = 0;
    for (const b of m.batches) {
      if (b.tanggalKadaluarsa >= today) {
        layak += b.stok;
        nilaiAset += b.stok * Number(m.hargaBeli);
        if (b.tanggalKadaluarsa <= limit)
          hampirKadaluarsa.push({ medicineId: m.id, medicineNama: m.nama, batchNumber: b.batchNumber, stok: b.stok, tanggalKadaluarsa: b.tanggalKadaluarsa });
      } else sudahKadaluarsa += b.stok;
    }
    totalStok += layak;
    if (layak <= m.stokMinimum) stokMenipis.push({ id: m.id, nama: m.nama, kodeObat: m.kodeObat, totalStok: layak, stokMinimum: m.stokMinimum });
  }

  hampirKadaluarsa.sort((a, b) => a.tanggalKadaluarsa - b.tanggalKadaluarsa);
  stokMenipis.sort((a, b) => a.totalStok - b.totalStok);

  res.json({
    totalItem: meds.length,
    totalStok,
    nilaiAset: isAdmin ? nilaiAset : null,
    sudahKadaluarsa,
    expiryDays: days,
    stokMenipis,
    hampirKadaluarsa,
  });
});

module.exports = router;
