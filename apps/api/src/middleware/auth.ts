import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import fp from 'fastify-plugin';
import { eq, and, gt } from 'drizzle-orm';
import { db } from '../db';
import { sessions, users, organisations } from '../db/schema';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: string;
  organisationId: string;
  organisationName: string;
}

declare module 'fastify' {
  interface FastifyRequest {
    user: AuthUser;
  }
}

async function authPlugin(fastify: FastifyInstance) {
  fastify.decorateRequest('user', null as unknown as AuthUser);
}

export const registerAuthDecorator = fp(authPlugin, {
  name: 'auth-decorator',
});

export async function authenticate(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  try {
    // Extract token from cookie or Authorization header
    let token: string | undefined;

    const cookieToken = request.cookies?.session;
    if (cookieToken) {
      token = cookieToken;
    }

    if (!token) {
      const authHeader = request.headers.authorization;
      if (authHeader?.startsWith('Bearer ')) {
        token = authHeader.slice(7);
      }
    }

    if (!token) {
      reply.code(401).send({ error: 'Authentication required' });
      return;
    }

    // Look up session with user and org info
    const sessionRows = await db
      .select({
        sessionId: sessions.id,
        expiresAt: sessions.expiresAt,
        userId: users.id,
        email: users.email,
        name: users.name,
        role: users.role,
        isActive: users.isActive,
        organisationId: organisations.id,
        organisationName: organisations.name,
      })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .innerJoin(organisations, eq(sessions.organisationId, organisations.id))
      .where(
        and(
          eq(sessions.token, token),
          gt(sessions.expiresAt, new Date()),
        ),
      )
      .limit(1);

    if (sessionRows.length === 0) {
      reply.code(401).send({ error: 'Invalid or expired session' });
      return;
    }

    const session = sessionRows[0];

    if (!session.isActive) {
      reply.code(403).send({ error: 'Account is deactivated' });
      return;
    }

    request.user = {
      id: session.userId,
      email: session.email,
      name: session.name,
      role: session.role,
      organisationId: session.organisationId,
      organisationName: session.organisationName,
    };
  } catch (error) {
    request.log.error(error, 'Authentication error');
    reply.code(500).send({ error: 'Authentication error' });
  }
}
