require('dotenv').config();
if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET belum diset di .env');
const app = require('./app');
const port = process.env.PORT || 3000;
app.listen(port, '0.0.0.0', () => console.log(`MM API berjalan di :${port}`));
