import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { authRouter } from './routes/auth.ts';
import { collegesRouter } from './routes/colleges.ts';
import { applicationsRouter } from './routes/applications.ts';
import { benefitClaimsRouter } from './routes/benefitClaims.ts';
import { campaignsRouter } from './routes/campaigns.ts';
import { deliverablesRouter } from './routes/deliverables.ts';
import { walletRouter } from './routes/wallet.ts';
import { adminRouter } from './routes/admin.ts';
import { seedDatabase } from './db/seed.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files securely
const uploadsDir = path.join(__dirname, '../uploads');
app.use('/uploads', express.static(uploadsDir));

// Serve static frontend build files compiled by Webpack
const distDir = path.join(__dirname, '../dist');
app.use(express.static(distDir));

// API Routes
app.use('/api/auth', authRouter);
app.use('/api/colleges', collegesRouter);
app.use('/api/applications', applicationsRouter);
app.use('/api/benefit-claims', benefitClaimsRouter);
app.use('/api/campaigns', campaignsRouter);
app.use('/api/deliverables', deliverablesRouter);
app.use('/api/wallet', walletRouter);
app.use('/api/admin', adminRouter);

// Healthcheck
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'CampusCash Full-Stack API', timestamp: new Date().toISOString() });
});

// Fallback to index.html for React SPA client routing
app.get('*', (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

// Seed database on launch and start server
async function startServer() {
  try {
    await seedDatabase();
    app.listen(PORT, () => {
      console.log(`🚀 CampusCash Full-Stack Application listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
  }
}

startServer();
