import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { eq, and, isNull } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import { db } from '../db';
import { users, organisations, sessions } from '../db/schema';
import { authenticate } from '../middleware/auth';

const registerSchema = z.object({
  email: z.string().email().max(255),
  password: z.string().min(8).max(128),
  name: z.string().min(1).max(255),
  organisationName: z.string().min(1).max(255),
  industry: z.string().max(100).optional(),
});

const loginSchema = z.object({
  email: z.string().email().max(255),
  password: z.string().min(1).max(128),
});

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 100);
}

export default async function authRoutes(fastify: FastifyInstance) {
  // ─── REGISTER ──────────────────────────────────────
  fastify.post(
    '/api/auth/register',
    async (
      request: FastifyRequest<{ Body: z.infer<typeof registerSchema> }>,
      reply: FastifyReply,
    ) => {
      const parsed = registerSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Validation failed',
          details: parsed.error.flatten(),
        });
      }

      const { email, password, name, organisationName, industry } = parsed.data;

      try {
        // Check if a user with this email already exists (across any org)
        const existingUsers = await db
          .select({ id: users.id })
          .from(users)
          .where(and(eq(users.email, email), isNull(users.deletedAt)))
          .limit(1);

        if (existingUsers.length > 0) {
          return reply.code(409).send({ error: 'Email already registered' });
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 12);

        // Create organisation
        const slug = generateSlug(organisationName);
        const [org] = await db
          .insert(organisations)
          .values({
            name: organisationName,
            slug: `${slug}-${randomUUID().slice(0, 8)}`,
            industry: industry || null,
            primaryContactEmail: email,
            subscriptionTier: 'free',
            subscriptionStatus: 'trial',
            trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 days
          })
          .returning();

        // Create user as owner
        const [user] = await db
          .insert(users)
          .values({
            organisationId: org.id,
            email,
            passwordHash,
            name,
            role: 'owner',
            isActive: true,
            emailVerified: false,
          })
          .returning({
            id: users.id,
            email: users.email,
            name: users.name,
            role: users.role,
            organisationId: users.organisationId,
          });

        // Create session
        const token = randomUUID();
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

        await db.insert(sessions).values({
          userId: user.id,
          organisationId: org.id,
          token,
          expiresAt,
          ipAddress: request.ip,
          userAgent: request.headers['user-agent'] || null,
        });

        // Set session cookie
        reply.setCookie('session', token, {
          path: '/',
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          maxAge: 7 * 24 * 60 * 60, // 7 days in seconds
        });

        return reply.code(201).send({
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
          },
          organisation: {
            id: org.id,
            name: org.name,
            slug: org.slug,
          },
          token,
        });
      } catch (error) {
        request.log.error(error, 'Registration error');
        return reply.code(500).send({ error: 'Registration failed' });
      }
    },
  );

  // ─── LOGIN ─────────────────────────────────────────
  fastify.post(
    '/api/auth/login',
    async (
      request: FastifyRequest<{ Body: z.infer<typeof loginSchema> }>,
      reply: FastifyReply,
    ) => {
      const parsed = loginSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Validation failed',
          details: parsed.error.flatten(),
        });
      }

      const { email, password } = parsed.data;

      try {
        // Find user by email
        const userRows = await db
          .select({
            id: users.id,
            email: users.email,
            name: users.name,
            role: users.role,
            passwordHash: users.passwordHash,
            organisationId: users.organisationId,
            isActive: users.isActive,
          })
          .from(users)
          .where(and(eq(users.email, email), isNull(users.deletedAt)))
          .limit(1);

        if (userRows.length === 0) {
          return reply.code(401).send({ error: 'Invalid email or password' });
        }

        const user = userRows[0];

        if (!user.isActive) {
          return reply.code(403).send({ error: 'Account is deactivated' });
        }

        // Verify password
        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) {
          return reply.code(401).send({ error: 'Invalid email or password' });
        }

        // Get organisation info
        const orgRows = await db
          .select({
            id: organisations.id,
            name: organisations.name,
            slug: organisations.slug,
          })
          .from(organisations)
          .where(eq(organisations.id, user.organisationId))
          .limit(1);

        if (orgRows.length === 0) {
          return reply.code(500).send({ error: 'Organisation not found' });
        }

        const org = orgRows[0];

        // Create session
        const token = randomUUID();
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

        await db.insert(sessions).values({
          userId: user.id,
          organisationId: user.organisationId,
          token,
          expiresAt,
          ipAddress: request.ip,
          userAgent: request.headers['user-agent'] || null,
        });

        // Update last login
        await db
          .update(users)
          .set({ lastLoginAt: new Date() })
          .where(eq(users.id, user.id));

        // Set session cookie
        reply.setCookie('session', token, {
          path: '/',
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          maxAge: 7 * 24 * 60 * 60,
        });

        return reply.send({
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
          },
          organisation: {
            id: org.id,
            name: org.name,
            slug: org.slug,
          },
          token,
        });
      } catch (error) {
        request.log.error(error, 'Login error');
        return reply.code(500).send({ error: 'Login failed' });
      }
    },
  );

  // ─── LOGOUT ────────────────────────────────────────
  fastify.post(
    '/api/auth/logout',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        // Get token from cookie or header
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

        if (token) {
          // Delete the session
          await db.delete(sessions).where(eq(sessions.token, token));
        }

        // Clear cookie
        reply.clearCookie('session', { path: '/' });

        return reply.send({ message: 'Logged out successfully' });
      } catch (error) {
        request.log.error(error, 'Logout error');
        return reply.code(500).send({ error: 'Logout failed' });
      }
    },
  );

  // ─── GET CURRENT USER (ME) ─────────────────────────
  fastify.get(
    '/api/auth/me',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const userRows = await db
          .select({
            id: users.id,
            email: users.email,
            name: users.name,
            role: users.role,
            avatarUrl: users.avatarUrl,
            jobTitle: users.jobTitle,
            department: users.department,
            organisationId: users.organisationId,
            createdAt: users.createdAt,
          })
          .from(users)
          .where(eq(users.id, request.user.id))
          .limit(1);

        if (userRows.length === 0) {
          return reply.code(404).send({ error: 'User not found' });
        }

        const orgRows = await db
          .select({
            id: organisations.id,
            name: organisations.name,
            slug: organisations.slug,
            subscriptionTier: organisations.subscriptionTier,
            subscriptionStatus: organisations.subscriptionStatus,
          })
          .from(organisations)
          .where(eq(organisations.id, request.user.organisationId))
          .limit(1);

        return reply.send({
          user: userRows[0],
          organisation: orgRows[0] || null,
        });
      } catch (error) {
        request.log.error(error, 'Error fetching current user');
        return reply.code(500).send({ error: 'Failed to fetch user' });
      }
    },
  );
}
