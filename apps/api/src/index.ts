import Fastify from 'fastify';
import cors from '@fastify/cors';
import cookie from '@fastify/cookie';
import rateLimit from '@fastify/rate-limit';
import multipart from '@fastify/multipart';
import { registerAuthDecorator } from './middleware/auth';
import authRoutes from './routes/auth';
import organisationRoutes from './routes/organisations';
import cisRoutes from './routes/cis';
import assessmentRoutes from './routes/assessments';
import documentRoutes from './routes/documents';
import projectRoutes from './routes/projects';
import aiRoutes from './routes/ai';
import notificationRoutes from './routes/notifications';
import reportRoutes from './routes/reports';

const PORT = parseInt(process.env.PORT || '3001', 10);
const HOST = process.env.HOST || '0.0.0.0';

async function buildServer() {
  const fastify = Fastify({
    logger: {
      level: process.env.LOG_LEVEL || 'info',
      transport:
        process.env.NODE_ENV !== 'production'
          ? { target: 'pino-pretty', options: { colorize: true } }
          : undefined,
    },
  });

  // ─── PLUGINS ──────────────────────────────────────────
  await fastify.register(cors, {
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true,
  });

  await fastify.register(cookie, {
    secret: process.env.COOKIE_SECRET || 'cisforge-cookie-secret-change-in-production',
  });

  await fastify.register(rateLimit, {
    max: 100,
    timeWindow: '1 minute',
  });

  await fastify.register(multipart, {
    limits: {
      fileSize: 50 * 1024 * 1024, // 50MB
    },
  });

  // ─── AUTH DECORATOR ───────────────────────────────────
  await fastify.register(registerAuthDecorator);

  // ─── ROUTES ───────────────────────────────────────────
  await fastify.register(authRoutes);
  await fastify.register(organisationRoutes);
  await fastify.register(cisRoutes);
  await fastify.register(assessmentRoutes);
  await fastify.register(documentRoutes);
  await fastify.register(projectRoutes);
  await fastify.register(aiRoutes);
  await fastify.register(notificationRoutes);
  await fastify.register(reportRoutes);

  // ─── HEALTH CHECK ────────────────────────────────────
  fastify.get('/api/health', async () => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  });

  // ─── ERROR HANDLER ───────────────────────────────────
  fastify.setErrorHandler((error, request, reply) => {
    request.log.error(error);

    if (error.validation) {
      return reply.code(400).send({
        error: 'Validation error',
        details: error.validation,
      });
    }

    if (error.statusCode === 429) {
      return reply.code(429).send({
        error: 'Too many requests. Please try again later.',
      });
    }

    const statusCode = error.statusCode || 500;
    return reply.code(statusCode).send({
      error:
        statusCode >= 500
          ? 'Internal server error'
          : error.message || 'An error occurred',
    });
  });

  return fastify;
}

async function start() {
  const fastify = await buildServer();

  try {
    await fastify.listen({ port: PORT, host: HOST });
    fastify.log.info(`CISForge API server listening on ${HOST}:${PORT}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
}

start();
