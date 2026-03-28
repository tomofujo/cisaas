import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { eq, and, isNull, desc } from 'drizzle-orm';
import { db } from '../db';
import {
  organisations,
  companyProfiles,
  generatedDocuments,
  cisSafeguards,
  cisControls,
} from '../db/schema';
import { authenticate } from '../middleware/auth';
import { requirePermission } from '../middleware/rbac';
import { extractOrgContext } from '../middleware/org-context';
import client from '../ai/claude-client';
import {
  buildChatSystemPrompt,
  buildPolicyGenerationPrompt,
  POLICY_GENERATION_SYSTEM_PROMPT,
  PolicyGenerationContext,
} from '../ai/prompts';

const chatSchema = z.object({
  messages: z.array(
    z.object({
      role: z.enum(['user', 'assistant']),
      content: z.string().min(1),
    }),
  ).min(1),
});

const generatePolicySchema = z.object({
  documentType: z.string().min(1).max(100),
  title: z.string().min(1).max(500),
  controlId: z.string().uuid().optional(),
  safeguardId: z.string().uuid().optional(),
  additionalContext: z.string().optional(),
});

export default async function aiRoutes(fastify: FastifyInstance) {
  // ─── STREAMING CHAT (SSE) ─────────────────────────
  fastify.post(
    '/api/organisations/:orgId/ai/chat',
    {
      preHandler: [
        authenticate,
        extractOrgContext,
        requirePermission('use_ai'),
      ],
    },
    async (
      request: FastifyRequest<{
        Params: { orgId: string };
        Body: z.infer<typeof chatSchema>;
      }>,
      reply: FastifyReply,
    ) => {
      const parsed = chatSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Validation failed',
          details: parsed.error.flatten(),
        });
      }

      try {
        const { orgId } = request.params;
        const { messages } = parsed.data;

        // Get organisation info
        const orgRows = await db
          .select()
          .from(organisations)
          .where(eq(organisations.id, orgId))
          .limit(1);

        if (orgRows.length === 0) {
          return reply.code(404).send({ error: 'Organisation not found' });
        }

        const org = orgRows[0];

        // Get company profile for context
        const profileRows = await db
          .select()
          .from(companyProfiles)
          .where(
            and(
              eq(companyProfiles.organisationId, orgId),
              isNull(companyProfiles.deletedAt),
            ),
          )
          .orderBy(desc(companyProfiles.createdAt))
          .limit(1);

        const profile = profileRows[0] || null;

        const systemPrompt = buildChatSystemPrompt({
          organisationName: org.name,
          industry: profile?.industry || org.industry || 'Not specified',
          implementationGroup: 'IG1',
          userRole: request.user.role,
        });

        // Set SSE headers
        reply.raw.writeHead(200, {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          Connection: 'keep-alive',
          'X-Accel-Buffering': 'no',
        });

        const stream = client.messages.stream({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 4096,
          system: systemPrompt,
          messages: messages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        });

        stream.on('text', (text) => {
          reply.raw.write(`data: ${JSON.stringify({ type: 'token', content: text })}\n\n`);
        });

        const finalMessage = await stream.finalMessage();
        const fullText = finalMessage.content
          .filter(
            (block): block is { type: 'text'; text: string } =>
              block.type === 'text',
          )
          .map((block) => block.text)
          .join('');

        reply.raw.write(
          `data: ${JSON.stringify({ type: 'done', content: fullText })}\n\n`,
        );
        reply.raw.end();
      } catch (error) {
        request.log.error(error, 'Error in AI chat');
        // If headers already sent, try to send error via SSE
        if (reply.raw.headersSent) {
          reply.raw.write(
            `data: ${JSON.stringify({ type: 'error', content: 'An error occurred during generation' })}\n\n`,
          );
          reply.raw.end();
        } else {
          return reply.code(500).send({ error: 'Failed to process chat' });
        }
      }
    },
  );

  // ─── GENERATE POLICY ──────────────────────────────
  fastify.post(
    '/api/organisations/:orgId/ai/generate-policy',
    {
      preHandler: [
        authenticate,
        extractOrgContext,
        requirePermission('generate_documents'),
      ],
    },
    async (
      request: FastifyRequest<{
        Params: { orgId: string };
        Body: z.infer<typeof generatePolicySchema>;
      }>,
      reply: FastifyReply,
    ) => {
      const parsed = generatePolicySchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Validation failed',
          details: parsed.error.flatten(),
        });
      }

      try {
        const { orgId } = request.params;
        const data = parsed.data;

        // Get organisation info
        const orgRows = await db
          .select()
          .from(organisations)
          .where(eq(organisations.id, orgId))
          .limit(1);

        if (orgRows.length === 0) {
          return reply.code(404).send({ error: 'Organisation not found' });
        }

        const org = orgRows[0];

        // Get company profile
        const profileRows = await db
          .select()
          .from(companyProfiles)
          .where(
            and(
              eq(companyProfiles.organisationId, orgId),
              isNull(companyProfiles.deletedAt),
            ),
          )
          .orderBy(desc(companyProfiles.createdAt))
          .limit(1);

        const profile = profileRows[0] || null;

        // Get control/safeguard info
        let controlTitle = 'General Security';
        let controlDescription = '';
        let safeguardTitle = 'General';
        let safeguardDescription = '';
        const relatedControlIds: string[] = [];
        const relatedSafeguardIds: string[] = [];

        if (data.safeguardId) {
          const sgRows = await db
            .select({
              safeguard: cisSafeguards,
              control: cisControls,
            })
            .from(cisSafeguards)
            .innerJoin(cisControls, eq(cisSafeguards.controlId, cisControls.id))
            .where(eq(cisSafeguards.id, data.safeguardId))
            .limit(1);

          if (sgRows.length > 0) {
            safeguardTitle = sgRows[0].safeguard.title;
            safeguardDescription = sgRows[0].safeguard.description;
            controlTitle = sgRows[0].control.title;
            controlDescription = sgRows[0].control.description;
            relatedControlIds.push(sgRows[0].control.id);
            relatedSafeguardIds.push(sgRows[0].safeguard.id);
          }
        } else if (data.controlId) {
          const ctrlRows = await db
            .select()
            .from(cisControls)
            .where(eq(cisControls.id, data.controlId))
            .limit(1);

          if (ctrlRows.length > 0) {
            controlTitle = ctrlRows[0].title;
            controlDescription = ctrlRows[0].description;
            relatedControlIds.push(ctrlRows[0].id);
          }
        }

        const ctx: PolicyGenerationContext = {
          organisationName: org.name,
          industry: profile?.industry || org.industry || 'Technology',
          employeeCount: profile?.employeeCount || org.employeeCount || 50,
          regulatoryRequirements: (profile?.regulatoryRequirements as string[]) || [],
          itInfrastructure: profile?.itInfrastructure || 'Not specified',
          riskTolerance: profile?.riskTolerance || 'medium',
          documentType: data.documentType,
          controlTitle,
          controlDescription,
          safeguardTitle,
          safeguardDescription,
          existingControls: (profile?.existingControls as string[]) || [],
          additionalContext: data.additionalContext,
        };

        // Set SSE headers for streaming response
        reply.raw.writeHead(200, {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          Connection: 'keep-alive',
          'X-Accel-Buffering': 'no',
        });

        const userPrompt = buildPolicyGenerationPrompt(ctx);
        let fullText = '';

        const stream = client.messages.stream({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 8192,
          system: POLICY_GENERATION_SYSTEM_PROMPT,
          messages: [{ role: 'user', content: userPrompt }],
        });

        stream.on('text', (text) => {
          fullText += text;
          reply.raw.write(`data: ${JSON.stringify({ type: 'token', content: text })}\n\n`);
        });

        await stream.finalMessage();

        // Save generated document to database
        const [doc] = await db
          .insert(generatedDocuments)
          .values({
            organisationId: orgId,
            documentType: data.documentType,
            title: data.title,
            content: fullText,
            metadata: {
              controlId: data.controlId || null,
              safeguardId: data.safeguardId || null,
            },
            status: 'draft',
            version: 1,
            generatedByUserId: request.user.id,
            relatedControlIds,
            relatedSafeguardIds,
          })
          .returning();

        reply.raw.write(
          `data: ${JSON.stringify({ type: 'done', documentId: doc.id, content: fullText })}\n\n`,
        );
        reply.raw.end();
      } catch (error) {
        request.log.error(error, 'Error generating policy');
        if (reply.raw.headersSent) {
          reply.raw.write(
            `data: ${JSON.stringify({ type: 'error', content: 'An error occurred during generation' })}\n\n`,
          );
          reply.raw.end();
        } else {
          return reply.code(500).send({ error: 'Failed to generate policy' });
        }
      }
    },
  );
}
