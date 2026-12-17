const router = require('express').Router();
const prisma = require('../lib/prisma');
const { adminOnly } = require('../middleware/auth');
const { httpError, startOfToday } = require('../lib/utils');

const shape = (m, isAdmin) => {
  const today = startOfToday();
  const aktif = (m.batches || []).filter((b) => b.stok > 0);
  const layak = aktif.filter((b) => b.tanggalKadaluarsa >= today); // yang bisa dijual
  const totalStok = layak.reduce((s, b) => s + b.stok, 0);
  const out = {
    ...m,
    hargaBeli: Number(m.hargaBeli),
    hargaJual: Number(m.hargaJual),
    totalStok,
    stokKadaluarsa: aktif.filter((b) => b.tanggalKadaluarsa < today).reduce((s, b) => s + b.stok, 0),
    expiredTerdekat: layak[0]?.tanggalKadaluarsa || null,
    stokMenipis: totalStok <= m.stokMinimum,
  };
  if (!isAdmin) delete out.hargaBeli; // staff tidak perlu lihat harga beli
  return out;
};

const include = {
  category: true,
  unit: true,
  batches: { orderBy: [{ tanggalKadaluarsa: 'asc' }, { id: 'asc' }] },
};

router.get('/', async (req, res) => {
  const { q, categoryId } = req.query;
  const rows = await prisma.medicine.findMany({
    where: {
      aktif: true,
      ...(categoryId ? { categoryId: +categoryId } : {}),
      ...(q ? { OR: [
        { nama: { contains: String(q), mode: 'insensitive' } },
        { kodeObat: { contains: String(q), mode: 'insensitive' } },
      ] } : {}),
    },
    include, orderBy: { nama: 'asc' }, take: 200,
  });
  res.json(rows.map((m) => shape(m, req.user.role === 'ADMIN')));
});

router.get('/:id', async (req, res) => {
  const m = await prisma.medicine.findUnique({ where: { id: +req.params.id }, include });
  if (!m || !m.aktif) throw httpError(404, 'Obat tidak ditemukan');
  res.json(shape(m, req.user.role === 'ADMIN'));
});

const clean = (b, partial = false) => {
  const d = {};
  if (b.kodeObat != null) d.kodeObat = String(b.kodeObat).trim();
  if (b.nama != null) d.nama = String(b.nama).trim();
  if (b.categoryId != null) d.categoryId = +b.categoryId;
  if (b.unitId != null) d.unitId = +b.unitId;
  if (b.hargaBeli != null) d.hargaBeli = Math.max(0, Number(b.hargaBeli) || 0);
  if (b.hargaJual != null) d.hargaJual = Math.max(0, Number(b.hargaJual) || 0);
  if (b.stokMinimum != null) d.stokMinimum = Math.max(0, parseInt(b.stokMinimum, 10) || 0);
  if (!partial && (!d.kodeObat || !d.nama || !d.categoryId || !d.unitId))
    throw httpError(400, 'kodeObat, nama, kategori, dan satuan wajib diisi');
  return d;
};

router.post('/', adminOnly, async (req, res) => {
  const m = await prisma.medicine.create({ data: clean(req.body || {}), include });
  res.status(201).json(shape(m, true));
});

router.put('/:id', adminOnly, async (req, res) => {
  const m = await prisma.medicine.update({ where: { id: +req.params.id }, data: clean(req.body || {}, true), include });
  res.json(shape(m, true));
});

// Soft delete: riwayat transaksi tetap aman
router.delete('/:id', adminOnly, async (req, res) => {
  await prisma.medicine.update({ where: { id: +req.params.id }, data: { aktif: false } });
  res.json({ ok: true });
});

module.exports = router;
