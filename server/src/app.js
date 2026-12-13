import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import { rateLimit } from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import { config } from './config/index.js';
import { swaggerSpecs } from './config/swagger.js';
import routes from './routes/index.js';
import { registry, httpMetrics } from './metrics.js';
import { auditLog } from './middleware/audit.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

const app = express();

// За reverse-proxy (Render тощо) потрібно довіряти X-Forwarded-For, інакше rate limit бачитиме IP проксі
if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);

app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173', credentials: true }));
app.use(httpMetrics);
if (config.env !== 'test') app.use(morgan(config.env === 'production' ? 'combined' : 'dev'));

// Метрики у форматі Prometheus. Якщо задано METRICS_TOKEN — потрібен Bearer-токен; у production без токена ендпоінт вимкнено
app.get('/metrics', async (req, res) => {
  const token = process.env.METRICS_TOKEN;
  if (token ? req.headers.authorization !== `Bearer ${token}` : config.env === 'production') {
    return res.status(token ? 401 : 404).json({ error: token ? 'Необхідна аутентифікація' : 'Не знайдено' });
  }
  res.set('Content-Type', registry.contentType).send(await registry.metrics());
});

// Демо-клієнт для перевірки WebSocket у браузері: /demo.html
app.use(express.static('public'));

const limiter = (limit, message) =>
  rateLimit({ windowMs: 15 * 60 * 1000, limit, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: message } });

app.use('/api/', limiter(Number(process.env.RATE_LIMIT) || 100, 'Забагато запитів з цієї IP-адреси, спробуйте пізніше'));
// Суворіший ліміт на вхід і реєстрацію — захист від підбору паролів
app.use(['/api/auth/login', '/api/auth/register'], limiter(Number(process.env.AUTH_RATE_LIMIT) || 20, 'Забагато спроб входу, спробуйте пізніше'));

app.use(express.json({ limit: '1mb' }));

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpecs, { explorer: true }));
app.get('/api-docs.json', (req, res) => res.json(swaggerSpecs));

app.get('/health', (req, res) => res.json({ status: 'ok' })); // перевірка стану для хостингу
app.use('/api', auditLog, routes);

app.use(notFound);
app.use(errorHandler);

export default app;
