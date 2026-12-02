import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import apiRoutes from './routes';

const app = express();
const PORT = Number(process.env.PORT) || 4000;

const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim())
  : ['http://localhost:3000', 'http://127.0.0.1:3000'];

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);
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
