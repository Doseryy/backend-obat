const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../lib/prisma');
const { auth } = require('../middleware/auth');
const { httpError } = require('../lib/utils');

const pub = (u) => ({ id: u.id, nama: u.nama, role: u.role, username: u.username });

router.post('/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) throw httpError(400, 'Username & password wajib diisi');
  const user = await prisma.user.findUnique({ where: { username: String(username).trim() } });
  if (!user || !user.aktif || !(await bcrypt.compare(password, user.password)))
    throw httpError(401, 'Username atau password salah');
  const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '12h' });
  res.json({ token, user: pub(user) });
});

router.get('/me', auth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (!user || !user.aktif) throw httpError(401, 'Akun tidak aktif');
  res.json(pub(user));
});

module.exports = router;
