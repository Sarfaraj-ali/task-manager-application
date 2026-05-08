import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import path from 'path';
import { fileURLToPath } from 'url';

import apiRoutes from './routes/index.js';
import { globalLimiter } from './middlewares/rateLimiter.js';
import { sanitizeBody } from './middlewares/sanitize.js';
import { errorHandler, notFound } from './middlewares/error.middleware.js';
import { swaggerSpec } from './docs/swagger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();

app.set('trust proxy', 1);

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(sanitizeBody);

app.use('/uploads', express.static(path.join(process.cwd(), process.env.UPLOAD_DIR || 'uploads')));

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, { customSiteTitle: 'Task Manager API Docs' }));
app.get('/api/docs.json', (req, res) => res.json(swaggerSpec));

app.use('/api', globalLimiter, apiRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
