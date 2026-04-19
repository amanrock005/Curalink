import express from 'express';
import cors from 'cors';
import chatRouter from './routes/chat.js';

const app = express();

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'curalink-api' });
});

app.use('/api', chatRouter);

export default app;
