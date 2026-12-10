import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import apiRoutes from './routes';

const app = express();
const PORT = Number(process.env.PORT) || 4000;

const defaultOrigins = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'https://simpel-crm.vercel.app',
];

const envOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',')
      .map((o) => o.trim().replace(/\/+$/, ''))
      .filter(Boolean)
  : [];

const allowedOrigins = Array.from(new Set([...defaultOrigins, ...envOrigins]));

const corsOptions: cors.CorsOptions = {
  origin: (origin, callback) => {
    if (!origin) {
      callback(null, true);
      return;
    }
    const cleanOrigin = origin.replace(/\/+$/, '');
    if (
      allowedOrigins.includes(cleanOrigin) ||
      /^https:\/\/simpel-[a-z0-9-]+\.vercel\.app$/i.test(cleanOrigin)
    ) {
      callback(null, true);
      return;
    }
    callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
app.use(express.json({ limit: '2mb' }));

app.use('/api', apiRoutes);

app.use((_req, res) => {
  res.status(404).json({ message: 'Endpoint API tidak ditemukan.' });
});

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`SIMPEL CRM API berjalan di http://localhost:${PORT}/api`);
  });
}

export default app;
