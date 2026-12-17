const router = require('express').Router();
const prisma = require('../lib/prisma');
const { adminOnly } = require('../middleware/auth');
const { sendReport } = require('../lib/export');
const { httpError, parseDate, startOfToday, fmtDate, fmtDateTime } = require('../lib/utils');

router.use(adminOnly);

const out = async (req, res, rep) => {
  const f = req.query.format;
  if (f === 'pdf' || f === 'xlsx') return sendReport(res, f, rep);
  res.json({ title: rep.title, columns: rep.columns.map(({ header, key }) => ({ header, key })), rows: rep.rows });
};

// GET /api/reports/transaksi?from=YYYY-MM-DD&to=YYYY-MM-DD&tipe=MASUK|KELUAR|PENYESUAIAN&format=json|pdf|xlsx
router.get('/transaksi', async (req, res) => {
  const { from, to, tipe } = req.query;
  const tanggal = {};
  if (from) tanggal.gte = parseDate(from);
  if (to) { const t = parseDate(to); t.setUTCDate(t.getUTCDate() + 1); tanggal.lt = t; }
  if (tipe && !['MASUK', 'KELUAR', 'PENYESUAIAN'].includes(tipe)) throw httpError(400, 'Tipe tidak valid');

  const details = await prisma.transactionDetail.findMany({
    where: { transaction: { ...(tipe ? { tipe } : {}), ...(Object.keys(tanggal).length ? { tanggal } : {}) } },
    include: { transaction: { include: { user: true } }, batch: { include: { medicine: true } } },
    orderBy: { transaction: { tanggal: 'desc' } },
    take: 5000,
  });

  const rows = details.map((d) => ({
    tanggal: fmtDateTime(d.transaction.tanggal),
    tipe: d.transaction.tipe,
    obat: d.batch.medicine.nama,
    batch: d.batch.batchNumber,
    jumlah: d.jumlah,
    harga: d.hargaSatuan != null ? Number(d.hargaSatuan) : '',
    user: d.transaction.user.nama,
  }));

  await out(req, res, {
    title: `Laporan Transaksi ${tipe || 'Semua'} ${from || ''} ${to ? 's/d ' + to : ''}`.trim(),
    filename: `laporan_transaksi_${Date.now()}`,
    columns: [
      { header: 'Tanggal', key: 'tanggal', width: 110 }, { header: 'Tipe', key: 'tipe', width: 80 },
      { header: 'Obat', key: 'obat', width: 190 }, { header: 'Batch', key: 'batch', width: 90 },
      { header: 'Jumlah', key: 'jumlah', width: 60 }, { header: 'Harga Satuan', key: 'harga', width: 90 },
      { header: 'Petugas', key: 'user', width: 120 },
    ],
    rows,
  });
});

// Obat yang sudah kadaluarsa dan masih ada stok (untuk dimusnahkan)
router.get('/kadaluarsa', async (req, res) => {
  const batches = await prisma.medicineBatch.findMany({
    where: { stok: { gt: 0 }, tanggalKadaluarsa: { lt: startOfToday() } },
    include: { medicine: { include: { unit: true } } },
    orderBy: { tanggalKadaluarsa: 'asc' },
  });
  const rows = batches.map((b) => ({
    kode: b.medicine.kodeObat, obat: b.medicine.nama, batch: b.batchNumber, stok: b.stok,
    satuan: b.medicine.unit.nama, kadaluarsa: fmtDate(b.tanggalKadaluarsa),
    nilai: b.stok * Number(b.medicine.hargaBeli),
  }));
  await out(req, res, {
    title: 'Laporan Obat Kadaluarsa (untuk dimusnahkan)',
    filename: `laporan_kadaluarsa_${Date.now()}`,
    columns: [
      { header: 'Kode', key: 'kode', width: 80 }, { header: 'Obat', key: 'obat', width: 200 },
      { header: 'Batch', key: 'batch', width: 90 }, { header: 'Stok', key: 'stok', width: 50 },
      { header: 'Satuan', key: 'satuan', width: 60 }, { header: 'Kadaluarsa', key: 'kadaluarsa', width: 90 },
      { header: 'Nilai (HPP)', key: 'nilai', width: 90 },
    ],
    rows,
  });
});

module.exports = router;
