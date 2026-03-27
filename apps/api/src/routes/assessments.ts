import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { eq, and, isNull, desc } from 'drizzle-orm';
import { db } from '../db';
import {
  assessments,
  safeguardAssessments,
  cisSafeguards,
  cisControls,
  organisations,
} from '../db/schema';
import { authenticate } from '../middleware/auth';
import { requirePermission } from '../middleware/rbac';
import { extractOrgContext } from '../middleware/org-context';
import client from '../ai/claude-client';
import {
  RECOMMENDATION_SYSTEM_PROMPT,
  buildRecommendationPrompt,
} from '../ai/prompts';

const createAssessmentSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  targetImplementationGroup: z.enum(['IG1', 'IG2', 'IG3']).default('IG1'),
  startDate: z.string().datetime().optional(),
  targetCompletionDate: z.string().datetime().optional(),
  assignedToUserId: z.string().uuid().optional(),
});

const updateAssessmentSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().optional(),
  targetImplementationGroup: z.enum(['IG1', 'IG2', 'IG3']).optional(),
  status: z.enum(['draft', 'in_progress', 'under_review', 'completed']).optional(),
  startDate: z.string().datetime().optional(),
  targetCompletionDate: z.string().datetime().optional(),
  assignedToUserId: z.string().uuid().nullable().optional(),
});

const updateSafeguardAssessmentSchema = z.object({
  status: z
    .enum([
      'not_assessed',
      'not_applicable',
      'not_implemented',
      'partially_implemented',
      'fully_implemented',
    ])
    .optional(),
  score: z.number().min(0).max(100).optional(),
  notes: z.string().optional(),
  remediationPlan: z.string().optional(),
  targetDate: z.string().datetime().optional(),
});

export default async function assessmentRoutes(fastify: FastifyInstance) {
  // ─── LIST ASSESSMENTS ──────────────────────────────
  fastify.get(
    '/api/organisations/:orgId/assessments',
    {
      preHandler: [
        authenticate,
        extractOrgContext,
        requirePermission('view_assessment'),
      ],
    },
    async (
      request: FastifyRequest<{ Params: { orgId: string } }>,
      reply: FastifyReply,
    ) => {
      try {
        const rows = await db
          .select()
          .from(assessments)
          .where(
            and(
              eq(assessments.organisationId, request.params.orgId),
              isNull(assessments.deletedAt),
            ),
          )
          .orderBy(desc(assessments.createdAt));

        return reply.send({ assessments: rows });
      } catch (error) {
        request.log.error(error, 'Error listing assessments');
        return reply.code(500).send({ error: 'Failed to list assessments' });
      }
    },
  );

  // ─── CREATE ASSESSMENT ─────────────────────────────
  fastify.post(
    '/api/organisations/:orgId/assessments',
    {
      preHandler: [
        authenticate,
        extractOrgContext,
        requirePermission('create_assessment'),
      ],
    },
    async (
      request: FastifyRequest<{
        Params: { orgId: string };
        Body: z.infer<typeof createAssessmentSchema>;
      }>,
      reply: FastifyReply,
    ) => {
      const parsed = createAssessmentSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Validation failed',
          details: parsed.error.flatten(),
        });
      }

      try {
        const data = parsed.data;

        const [assessment] = await db
          .insert(assessments)
          .values({
            organisationId: request.params.orgId,
            name: data.name,
            description: data.description || null,
            targetImplementationGroup: data.targetImplementationGroup,
            status: 'draft',
            startDate: data.startDate ? new Date(data.startDate) : null,
            targetCompletionDate: data.targetCompletionDate
              ? new Date(data.targetCompletionDate)
              : null,
            createdByUserId: request.user.id,
            assignedToUserId: data.assignedToUserId || null,
          })
          .returning();

        // Create safeguard assessment entries for all applicable safeguards
        const igFilter = data.targetImplementationGroup;
        let conditions = [isNull(cisSafeguards.deletedAt)];
        if (igFilter === 'IG1') {
          conditions.push(eq(cisSafeguards.implementationGroup1, true));
        } else if (igFilter === 'IG2') {
          conditions.push(eq(cisSafeguards.implementationGroup2, true));
        } else {
          conditions.push(eq(cisSafeguards.implementationGroup3, true));
        }

        const safeguards = await db
          .select({ id: cisSafeguards.id })
          .from(cisSafeguards)
          .where(and(...conditions));

        if (safeguards.length > 0) {
          await db.insert(safeguardAssessments).values(
            safeguards.map((sg) => ({
              assessmentId: assessment.id,
              safeguardId: sg.id,
              status: 'not_assessed' as const,
            })),
          );
        }

        return reply.code(201).send({ assessment });
      } catch (error) {
        request.log.error(error, 'Error creating assessment');
        return reply.code(500).send({ error: 'Failed to create assessment' });
      }
    },
  );

  // ─── GET ASSESSMENT ────────────────────────────────
  fastify.get(
    '/api/organisations/:orgId/assessments/:assessmentId',
    {
      preHandler: [
        authenticate,
        extractOrgContext,
        requirePermission('view_assessment'),
      ],
    },
    async (
      request: FastifyRequest<{
        Params: { orgId: string; assessmentId: string };
      }>,
      reply: FastifyReply,
    ) => {
      try {
        const { orgId, assessmentId } = request.params;

        const rows = await db
          .select()
          .from(assessments)
          .where(
            and(
              eq(assessments.id, assessmentId),
              eq(assessments.organisationId, orgId),
              isNull(assessments.deletedAt),
            ),
          )
          .limit(1);

        if (rows.length === 0) {
          return reply.code(404).send({ error: 'Assessment not found' });
        }

        // Get safeguard assessment summary
        const sgAssessments = await db
          .select({
            status: safeguardAssessments.status,
          })
          .from(safeguardAssessments)
          .where(
            and(
              eq(safeguardAssessments.assessmentId, assessmentId),
              isNull(safeguardAssessments.deletedAt),
            ),
          );

        const statusCounts: Record<string, number> = {};
        for (const sa of sgAssessments) {
          statusCounts[sa.status] = (statusCounts[sa.status] || 0) + 1;
        }

        return reply.send({
          assessment: rows[0],
          summary: {
            totalSafeguards: sgAssessments.length,
            statusCounts,
          },
        });
      } catch (error) {
        request.log.error(error, 'Error fetching assessment');
        return reply.code(500).send({ error: 'Failed to fetch assessment' });
      }
    },
  );

  // ─── UPDATE ASSESSMENT ─────────────────────────────
  fastify.patch(
    '/api/organisations/:orgId/assessments/:assessmentId',
    {
      preHandler: [
        authenticate,
        extractOrgContext,
        requirePermission('edit_assessment'),
      ],
    },
    async (
      request: FastifyRequest<{
        Params: { orgId: string; assessmentId: string };
        Body: z.infer<typeof updateAssessmentSchema>;
      }>,
      reply: FastifyReply,
    ) => {
      const parsed = updateAssessmentSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Validation failed',
          details: parsed.error.flatten(),
        });
      }

      try {
        const { orgId, assessmentId } = request.params;

        // Verify assessment exists and belongs to this org
        const existing = await db
          .select({ id: assessments.id, status: assessments.status })
          .from(assessments)
          .where(
            and(
              eq(assessments.id, assessmentId),
              eq(assessments.organisationId, orgId),
              isNull(assessments.deletedAt),
            ),
          )
          .limit(1);

        if (existing.length === 0) {
          return reply.code(404).send({ error: 'Assessment not found' });
        }

        if (existing[0].status === 'locked') {
          return reply.code(403).send({ error: 'Assessment is locked and cannot be modified' });
        }

        const data = parsed.data;
        const updateData: Record<string, unknown> = { updatedAt: new Date() };

        if (data.name !== undefined) updateData.name = data.name;
        if (data.description !== undefined) updateData.description = data.description;
        if (data.targetImplementationGroup !== undefined)
          updateData.targetImplementationGroup = data.targetImplementationGroup;
        if (data.status !== undefined) {
          updateData.status = data.status;
          if (data.status === 'completed') {
            updateData.completedAt = new Date();
          }
        }
        if (data.startDate !== undefined)
          updateData.startDate = new Date(data.startDate);
        if (data.targetCompletionDate !== undefined)
          updateData.targetCompletionDate = new Date(data.targetCompletionDate);
        if (data.assignedToUserId !== undefined)
          updateData.assignedToUserId = data.assignedToUserId;

        const [updated] = await db
          .update(assessments)
          .set(updateData)
          .where(eq(assessments.id, assessmentId))
          .returning();

        return reply.send({ assessment: updated });
      } catch (error) {
        request.log.error(error, 'Error updating assessment');
        return reply.code(500).send({ error: 'Failed to update assessment' });
      }
    },
  );

  // ─── CLONE ASSESSMENT ──────────────────────────────
  fastify.post(
    '/api/organisations/:orgId/assessments/:assessmentId/clone',
    {
      preHandler: [
        authenticate,
        extractOrgContext,
        requirePermission('create_assessment'),
      ],
    },
    async (
      request: FastifyRequest<{
        Params: { orgId: string; assessmentId: string };
      }>,
      reply: FastifyReply,
    ) => {
      try {
        const { orgId, assessmentId } = request.params;

        // Fetch original assessment
        const originalRows = await db
          .select()
          .from(assessments)
          .where(
            and(
              eq(assessments.id, assessmentId),
              eq(assessments.organisationId, orgId),
              isNull(assessments.deletedAt),
            ),
          )
          .limit(1);

        if (originalRows.length === 0) {
          return reply.code(404).send({ error: 'Assessment not found' });
        }

        const original = originalRows[0];

        // Create cloned assessment
        const [cloned] = await db
          .insert(assessments)
          .values({
            organisationId: orgId,
            name: `${original.name} (Copy)`,
            description: original.description,
            targetImplementationGroup: original.targetImplementationGroup,
            status: 'draft',
            createdByUserId: request.user.id,
            assignedToUserId: original.assignedToUserId,
          })
          .returning();

        // Clone safeguard assessments
        const originalSgAssessments = await db
          .select()
          .from(safeguardAssessments)
          .where(
            and(
              eq(safeguardAssessments.assessmentId, assessmentId),
              isNull(safeguardAssessments.deletedAt),
            ),
          );

        if (originalSgAssessments.length > 0) {
          await db.insert(safeguardAssessments).values(
            originalSgAssessments.map((sa) => ({
              assessmentId: cloned.id,
              safeguardId: sa.safeguardId,
              status: sa.status,
              score: sa.score,
              notes: sa.notes,
              remediationPlan: sa.remediationPlan,
              targetDate: sa.targetDate,
            })),
          );
        }

        return reply.code(201).send({ assessment: cloned });
      } catch (error) {
        request.log.error(error, 'Error cloning assessment');
        return reply.code(500).send({ error: 'Failed to clone assessment' });
      }
    },
  );

  // ─── LOCK ASSESSMENT ───────────────────────────────
  fastify.post(
    '/api/organisations/:orgId/assessments/:assessmentId/lock',
    {
      preHandler: [
        authenticate,
        extractOrgContext,
        requirePermission('lock_assessment'),
      ],
    },
    async (
      request: FastifyRequest<{
        Params: { orgId: string; assessmentId: string };
      }>,
      reply: FastifyReply,
    ) => {
      try {
        const { orgId, assessmentId } = request.params;

        const existing = await db
          .select({ id: assessments.id, status: assessments.status })
          .from(assessments)
          .where(
            and(
              eq(assessments.id, assessmentId),
              eq(assessments.organisationId, orgId),
              isNull(assessments.deletedAt),
            ),
          )
          .limit(1);

        if (existing.length === 0) {
          return reply.code(404).send({ error: 'Assessment not found' });
        }

        const [locked] = await db
          .update(assessments)
          .set({
            status: 'locked',
            completedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(assessments.id, assessmentId))
          .returning();

        return reply.send({ assessment: locked });
      } catch (error) {
        request.log.error(error, 'Error locking assessment');
        return reply.code(500).send({ error: 'Failed to lock assessment' });
      }
    },
  );

  // ─── GET SAFEGUARD ASSESSMENTS ─────────────────────
  fastify.get(
    '/api/organisations/:orgId/assessments/:assessmentId/safeguards',
    {
      preHandler: [
        authenticate,
        extractOrgContext,
        requirePermission('view_assessment'),
      ],
    },
    async (
      request: FastifyRequest<{
        Params: { orgId: string; assessmentId: string };
      }>,
      reply: FastifyReply,
    ) => {
      try {
        const { orgId, assessmentId } = request.params;

        // Verify assessment exists
        const assessmentRows = await db
          .select({ id: assessments.id })
          .from(assessments)
          .where(
            and(
              eq(assessments.id, assessmentId),
              eq(assessments.organisationId, orgId),
              isNull(assessments.deletedAt),
            ),
          )
          .limit(1);

        if (assessmentRows.length === 0) {
          return reply.code(404).send({ error: 'Assessment not found' });
        }

        const rows = await db
          .select({
            safeguardAssessment: safeguardAssessments,
            safeguard: cisSafeguards,
            control: cisControls,
          })
          .from(safeguardAssessments)
          .innerJoin(
            cisSafeguards,
            eq(safeguardAssessments.safeguardId, cisSafeguards.id),
          )
          .innerJoin(cisControls, eq(cisSafeguards.controlId, cisControls.id))
          .where(
            and(
              eq(safeguardAssessments.assessmentId, assessmentId),
              isNull(safeguardAssessments.deletedAt),
            ),
          )
          .orderBy(cisSafeguards.safeguardNumber);

        return reply.send({
          safeguardAssessments: rows.map((r) => ({
            ...r.safeguardAssessment,
            safeguard: r.safeguard,
            control: r.control,
          })),
        });
      } catch (error) {
        request.log.error(error, 'Error fetching safeguard assessments');
        return reply
          .code(500)
          .send({ error: 'Failed to fetch safeguard assessments' });
      }
    },
  );

  // ─── UPDATE SAFEGUARD ASSESSMENT ───────────────────
  fastify.patch(
    '/api/organisations/:orgId/assessments/:assessmentId/safeguards/:safeguardId',
    {
      preHandler: [
        authenticate,
        extractOrgContext,
        requirePermission('edit_assessment'),
      ],
    },
    async (
      request: FastifyRequest<{
        Params: { orgId: string; assessmentId: string; safeguardId: string };
        Body: z.infer<typeof updateSafeguardAssessmentSchema>;
      }>,
      reply: FastifyReply,
    ) => {
      const parsed = updateSafeguardAssessmentSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Validation failed',
          details: parsed.error.flatten(),
        });
      }

      try {
        const { orgId, assessmentId, safeguardId } = request.params;

        // Verify assessment exists, belongs to org, and is not locked
        const assessmentRows = await db
          .select({ id: assessments.id, status: assessments.status })
          .from(assessments)
          .where(
            and(
              eq(assessments.id, assessmentId),
              eq(assessments.organisationId, orgId),
              isNull(assessments.deletedAt),
            ),
          )
          .limit(1);

        if (assessmentRows.length === 0) {
          return reply.code(404).send({ error: 'Assessment not found' });
        }

        if (assessmentRows[0].status === 'locked') {
          return reply.code(403).send({ error: 'Assessment is locked and cannot be modified' });
        }

        // Find the safeguard assessment
        const sgaRows = await db
          .select({ id: safeguardAssessments.id })
          .from(safeguardAssessments)
          .where(
            and(
              eq(safeguardAssessments.assessmentId, assessmentId),
              eq(safeguardAssessments.safeguardId, safeguardId),
              isNull(safeguardAssessments.deletedAt),
            ),
          )
          .limit(1);

        if (sgaRows.length === 0) {
          return reply
            .code(404)
            .send({ error: 'Safeguard assessment not found' });
        }

        const data = parsed.data;
        const updateData: Record<string, unknown> = { updatedAt: new Date() };

        if (data.status !== undefined) updateData.status = data.status;
        if (data.score !== undefined)
          updateData.score = String(data.score);
        if (data.notes !== undefined) updateData.notes = data.notes;
        if (data.remediationPlan !== undefined)
          updateData.remediationPlan = data.remediationPlan;
        if (data.targetDate !== undefined)
          updateData.targetDate = new Date(data.targetDate);

        updateData.assessedByUserId = request.user.id;
        updateData.assessedAt = new Date();

        const [updated] = await db
          .update(safeguardAssessments)
          .set(updateData)
          .where(eq(safeguardAssessments.id, sgaRows[0].id))
          .returning();

        return reply.send({ safeguardAssessment: updated });
      } catch (error) {
        request.log.error(error, 'Error updating safeguard assessment');
        return reply
          .code(500)
          .send({ error: 'Failed to update safeguard assessment' });
      }
    },
  );

  // ─── AI RECOMMENDATION FOR SAFEGUARD ───────────────
  fastify.post(
    '/api/organisations/:orgId/assessments/:assessmentId/safeguards/:safeguardId/ai-recommendation',
    {
      preHandler: [
        authenticate,
        extractOrgContext,
        requirePermission('use_ai'),
      ],
    },
    async (
      request: FastifyRequest<{
        Params: { orgId: string; assessmentId: string; safeguardId: string };
      }>,
      reply: FastifyReply,
    ) => {
      try {
        const { orgId, assessmentId, safeguardId } = request.params;

        // Fetch assessment
        const assessmentRows = await db
          .select()
          .from(assessments)
          .where(
            and(
              eq(assessments.id, assessmentId),
              eq(assessments.organisationId, orgId),
              isNull(assessments.deletedAt),
            ),
          )
          .limit(1);

        if (assessmentRows.length === 0) {
          return reply.code(404).send({ error: 'Assessment not found' });
        }

        // Fetch safeguard assessment with safeguard info
        const sgaRows = await db
          .select({
            sga: safeguardAssessments,
            safeguard: cisSafeguards,
          })
          .from(safeguardAssessments)
          .innerJoin(
            cisSafeguards,
            eq(safeguardAssessments.safeguardId, cisSafeguards.id),
          )
          .where(
            and(
              eq(safeguardAssessments.assessmentId, assessmentId),
              eq(safeguardAssessments.safeguardId, safeguardId),
              isNull(safeguardAssessments.deletedAt),
            ),
          )
          .limit(1);

        if (sgaRows.length === 0) {
          return reply
            .code(404)
            .send({ error: 'Safeguard assessment not found' });
        }

        // Fetch org info
        const orgRows = await db
          .select()
          .from(organisations)
          .where(eq(organisations.id, orgId))
          .limit(1);

        const org = orgRows[0];
        const assessment = assessmentRows[0];
        const { sga, safeguard } = sgaRows[0];

        const prompt = buildRecommendationPrompt({
          organisationName: org.name,
          industry: org.industry || 'Not specified',
          implementationGroup: assessment.targetImplementationGroup,
          assessmentName: assessment.name,
          safeguardTitle: safeguard.title,
          safeguardDescription: safeguard.description,
          currentStatus: sga.status,
          currentScore: sga.score,
          notes: sga.notes,
        });

        const message = await client.messages.create({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 4096,
          system: RECOMMENDATION_SYSTEM_PROMPT,
          messages: [{ role: 'user', content: prompt }],
        });

        const recommendation = message.content
          .filter(
            (block): block is { type: 'text'; text: string } =>
              block.type === 'text',
          )
          .map((block) => block.text)
          .join('');

        return reply.send({ recommendation });
      } catch (error) {
        request.log.error(error, 'Error generating AI recommendation');
        return reply
          .code(500)
          .send({ error: 'Failed to generate AI recommendation' });
      }
    },
  );
}
