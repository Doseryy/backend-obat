const router = require('express').Router();
const bcrypt = require('bcryptjs');
const prisma = require('../lib/prisma');
const { adminOnly } = require('../middleware/auth');
const { httpError } = require('../lib/utils');

router.use(adminOnly);
const sel = { id: true, nama: true, role: true, username: true, aktif: true, createdAt: true };

router.get('/', async (_, res) => res.json(await prisma.user.findMany({ select: sel, orderBy: { id: 'asc' } })));

router.post('/', async (req, res) => {
  const { nama, username, password, role } = req.body || {};
  if (!nama || !username || !password) throw httpError(400, 'nama, username, password wajib');
  if (String(password).length < 6) throw httpError(400, 'Password minimal 6 karakter');
  const u = await prisma.user.create({
    data: { nama, username: username.trim(), password: await bcrypt.hash(password, 10), role: role === 'ADMIN' ? 'ADMIN' : 'STAFF' },
    select: sel,
  });
  res.status(201).json(u);
});

router.put('/:id', async (req, res) => {
  const id = +req.params.id;
  const { nama, password, role, aktif } = req.body || {};
  if (id === req.user.id && (aktif === false || (role && role !== 'ADMIN')))
    throw httpError(400, 'Tidak bisa menonaktifkan / menurunkan role akun sendiri');
  const data = {};
  if (nama) data.nama = nama;
  if (role) data.role = role === 'ADMIN' ? 'ADMIN' : 'STAFF';
  if (typeof aktif === 'boolean') data.aktif = aktif;
  if (password) {
    if (String(password).length < 6) throw httpError(400, 'Password minimal 6 karakter');
    data.password = await bcrypt.hash(password, 10);
  }
  res.json(await prisma.user.update({ where: { id }, data, select: sel }));
});

module.exports = router;
