import client from 'prom-client';

export const registry = new client.Registry();
if (process.env.NODE_ENV !== 'test') client.collectDefaultMetrics({ register: registry });

const make = (Type, config) => new Type({ ...config, registers: [registry] });

export const httpDuration = make(client.Histogram, {
  name: 'http_request_duration_seconds',
  help: 'Тривалість HTTP-запитів',
  labelNames: ['method', 'route', 'status'],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5],
});
export const socketConnections = make(client.Gauge, { name: 'socket_connections', help: 'Активні WebSocket-з\'єднання' });
export const realtimeEmitted = make(client.Counter, { name: 'realtime_events_total', help: 'Надіслані realtime-події', labelNames: ['name'] });
export const socketRateLimited = make(client.Counter, { name: 'socket_rate_limited_total', help: 'Відхилені WebSocket-події (rate limit)' });
export const cacheOps = make(client.Counter, { name: 'cache_operations_total', help: 'Звернення до кешу', labelNames: ['prefix', 'result'] });
export const notificationsCreated = make(client.Counter, { name: 'notifications_created_total', help: 'Створені сповіщення', labelNames: ['type', 'priority'] });

export function httpMetrics(req, res, next) {
  const end = httpDuration.startTimer();
  res.on('finish', () => {
    const route = req.route ? `${req.baseUrl}${req.route.path}` : 'unmatched';
    end({ method: req.method, route, status: res.statusCode });
  });
  next();
}
