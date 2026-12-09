import 'dotenv/config';
import express from 'express';
import path from 'path';
import { compactBulletinDraft, generateBulletinDraft } from './lib/buletinAi';

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '1mb' }));

app.post('/api/buletin/generate', async (req, res) => {
  const result = await generateBulletinDraft(req.body ?? {});
  if (result.error) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.status(result.status).json(result.data);
});

app.post('/api/buletin/compact', async (req, res) => {
  const result = await compactBulletinDraft(req.body ?? {});
  if (result.error) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.status(result.status).json(result.data);
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Studio Buletin Dakwah berjalan di http://localhost:${PORT}`);
  });
}

startServer();
