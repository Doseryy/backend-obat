const express = require('express');
const prisma = require('../lib/prisma');
const { adminOnly } = require('../middleware/auth');
const { httpError } = require('../lib/utils');

module.exports = (model) => {
  const router = express.Router();
  router.get('/', async (_, res) => res.json(await prisma[model].findMany({ orderBy: { nama: 'asc' } })));
  router.post('/', adminOnly, async (req, res) => {
    const nama = String(req.body?.nama || '').trim();
    if (!nama) throw httpError(400, 'Nama wajib diisi');
    res.status(201).json(await prisma[model].create({ data: { nama } }));
  });
  router.put('/:id', adminOnly, async (req, res) => {
    const nama = String(req.body?.nama || '').trim();
    if (!nama) throw httpError(400, 'Nama wajib diisi');
    res.json(await prisma[model].update({ where: { id: +req.params.id }, data: { nama } }));
  });
  router.delete('/:id', adminOnly, async (req, res) => {
    await prisma[model].delete({ where: { id: +req.params.id } }); // P2003 jika masih dipakai
    res.json({ ok: true });
  });
  return router;
};
