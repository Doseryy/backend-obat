require('express-async-errors');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { auth } = require('./middleware/auth');

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

app.get('/health', (_, res) => res.json({ ok: true, app: 'ManageMedicine' }));
app.use('/api/auth', require('./routes/auth'));

app.use('/api', auth); // semua route di bawah wajib login
app.use('/api/users', require('./routes/users'));
app.use('/api/categories', require('./routes/master')('category'));
app.use('/api/units', require('./routes/master')('unit'));
app.use('/api/medicines', require('./routes/medicines'));
app.use('/api/inbound', require('./routes/inbound'));
app.use('/api/outbound', require('./routes/outbound'));
app.use('/api/opname', require('./routes/opname'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/reports', require('./routes/reports'));

app.use((req, res) => res.status(404).json({ message: 'Endpoint tidak ditemukan' }));
app.use((err, req, res, next) => { // eslint-disable-line
  if (err.code === 'P2002') return res.status(409).json({ message: 'Data duplikat (sudah ada)' });
  if (err.code === 'P2025') return res.status(404).json({ message: 'Data tidak ditemukan' });
  if (err.code === 'P2003') return res.status(409).json({ message: 'Data masih dipakai data lain' });
  if (!err.status) console.error(err);
  res.status(err.status || 500).json({ message: err.status ? err.message : 'Terjadi kesalahan server' });
});

module.exports = app;
