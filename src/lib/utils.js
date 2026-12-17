const httpError = (status, message) => Object.assign(new Error(message), { status });

// Tanggal hari ini (00:00 UTC) untuk dibandingkan dengan kolom @db.Date
const startOfToday = () => { const d = new Date(); d.setUTCHours(0, 0, 0, 0); return d; };

// 'YYYY-MM-DD' -> Date (UTC midnight)
const parseDate = (s) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s))) throw httpError(400, 'Format tanggal harus YYYY-MM-DD');
  const d = new Date(`${s}T00:00:00.000Z`);
  if (isNaN(d)) throw httpError(400, 'Tanggal tidak valid');
  return d;
};

const posInt = (v, label = 'Jumlah') => {
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw httpError(400, `${label} harus bilangan bulat > 0`);
  return n;
};

const fmtDate = (d) => d ? new Date(d).toLocaleDateString('id-ID', { timeZone: 'UTC', day: '2-digit', month: 'short', year: 'numeric' }) : '-';
const fmtDateTime = (d) => d ? new Date(d).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-';

module.exports = { httpError, startOfToday, parseDate, posInt, fmtDate, fmtDateTime };
