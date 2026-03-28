import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { eq, and, isNull, desc } from 'drizzle-orm';
import { db } from '../db';
import {
  generatedDocuments,
  organisations,
  companyProfiles,
  cisSafeguards,
  cisControls,
} from '../db/schema';
import { authenticate } from '../middleware/auth';
import { requirePermission } from '../middleware/rbac';
import { extractOrgContext } from '../middleware/org-context';
import { generatePolicySync } from '../ai/policy-generator';
import { PolicyGenerationContext } from '../ai/prompts';

const generateDocumentSchema = z.object({
  documentType: z.string().min(1).max(100),
  title: z.string().min(1).max(500),
  controlId: z.string().uuid().optional(),
  safeguardId: z.string().uuid().optional(),
  additionalContext: z.string().optional(),
});

const updateDocumentSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  content: z.string().optional(),
  status: z.enum(['draft', 'under_review', 'approved', 'published', 'archived']).optional(),
  nextReviewDate: z.string().datetime().optional(),
});

const batchGenerateSchema = z.object({
  documents: z.array(
    z.object({
      documentType: z.string().min(1).max(100),
      title: z.string().min(1).max(500),
      controlId: z.string().uuid().optional(),
      safeguardId: z.string().uuid().optional(),
      additionalContext: z.string().optional(),
    }),
  ).min(1).max(10),
});

export default async function documentRoutes(fastify: FastifyInstance) {
  // ─── LIST DOCUMENTS ───────────────────────────────
  fastify.get(
    '/api/organisations/:orgId/documents',
    {
      preHandler: [
        authenticate,
        extractOrgContext,
        requirePermission('view_documents'),
      ],
    },
    async (
      request: FastifyRequest<{
        Params: { orgId: string };
        Querystring: { status?: string; documentType?: string };
      }>,
      reply: FastifyReply,
    ) => {
      try {
        const { orgId } = request.params;
        const query = request.query as { status?: string; documentType?: string };

        const conditions = [
          eq(generatedDocuments.organisationId, orgId),
          isNull(generatedDocuments.deletedAt),
        ];

        if (query.status) {
          conditions.push(eq(generatedDocuments.status, query.status));
        }
        if (query.documentType) {
          conditions.push(eq(generatedDocuments.documentType, query.documentType));
        }

        const docs = await db
          .select()
          .from(generatedDocuments)
          .where(and(...conditions))
          .orderBy(desc(generatedDocuments.createdAt));

        return reply.send({ documents: docs });
      } catch (error) {
        request.log.error(error, 'Error listing documents');
        return reply.code(500).send({ error: 'Failed to list documents' });
      }
    },
  );

  // ─── GENERATE DOCUMENT WITH AI ────────────────────
  fastify.post(
    '/api/organisations/:orgId/documents/generate',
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
        Body: z.infer<typeof generateDocumentSchema>;
      }>,
      reply: FastifyReply,
    ) => {
      const parsed = generateDocumentSchema.safeParse(request.body);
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

        // Get company profile if available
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

        // Get control/safeguard info if provided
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

        const content = await generatePolicySync(ctx);

        const [doc] = await db
          .insert(generatedDocuments)
          .values({
            organisationId: orgId,
            documentType: data.documentType,
            title: data.title,
            content,
            metadata: {
              controlId: data.controlId || null,
              safeguardId: data.safeguardId || null,
              generationContext: {
                industry: ctx.industry,
                employeeCount: ctx.employeeCount,
              },
            },
            status: 'draft',
            version: 1,
            generatedByUserId: request.user.id,
            relatedControlIds,
            relatedSafeguardIds,
          })
          .returning();

        return reply.code(201).send({ document: doc });
      } catch (error) {
        request.log.error(error, 'Error generating document');
        return reply.code(500).send({ error: 'Failed to generate document' });
      }
    },
  );

  // ─── GET DOCUMENT ─────────────────────────────────
  fastify.get(
    '/api/organisations/:orgId/documents/:docId',
    {
      preHandler: [
        authenticate,
        extractOrgContext,
        requirePermission('view_documents'),
      ],
    },
    async (
      request: FastifyRequest<{
        Params: { orgId: string; docId: string };
      }>,
      reply: FastifyReply,
    ) => {
      try {
        const { orgId, docId } = request.params;

        const rows = await db
          .select()
          .from(generatedDocuments)
          .where(
            and(
              eq(generatedDocuments.id, docId),
              eq(generatedDocuments.organisationId, orgId),
              isNull(generatedDocuments.deletedAt),
            ),
          )
          .limit(1);

        if (rows.length === 0) {
          return reply.code(404).send({ error: 'Document not found' });
        }

        return reply.send({ document: rows[0] });
      } catch (error) {
        request.log.error(error, 'Error fetching document');
        return reply.code(500).send({ error: 'Failed to fetch document' });
      }
    },
  );

  // ─── UPDATE DOCUMENT ──────────────────────────────
  fastify.patch(
    '/api/organisations/:orgId/documents/:docId',
    {
      preHandler: [
        authenticate,
        extractOrgContext,
        requirePermission('edit_documents'),
      ],
    },
    async (
      request: FastifyRequest<{
        Params: { orgId: string; docId: string };
        Body: z.infer<typeof updateDocumentSchema>;
      }>,
      reply: FastifyReply,
    ) => {
      const parsed = updateDocumentSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Validation failed',
          details: parsed.error.flatten(),
        });
      }

      try {
        const { orgId, docId } = request.params;

        const existing = await db
          .select({ id: generatedDocuments.id, version: generatedDocuments.version })
          .from(generatedDocuments)
          .where(
            and(
              eq(generatedDocuments.id, docId),
              eq(generatedDocuments.organisationId, orgId),
              isNull(generatedDocuments.deletedAt),
            ),
          )
          .limit(1);

        if (existing.length === 0) {
          return reply.code(404).send({ error: 'Document not found' });
        }

        const data = parsed.data;
        const updateData: Record<string, unknown> = { updatedAt: new Date() };

        if (data.title !== undefined) updateData.title = data.title;
        if (data.content !== undefined) {
          updateData.content = data.content;
          updateData.version = existing[0].version + 1;
        }
        if (data.status !== undefined) updateData.status = data.status;
        if (data.nextReviewDate !== undefined) {
          updateData.nextReviewDate = new Date(data.nextReviewDate);
        }

        const [updated] = await db
          .update(generatedDocuments)
          .set(updateData)
          .where(eq(generatedDocuments.id, docId))
          .returning();

        return reply.send({ document: updated });
      } catch (error) {
        request.log.error(error, 'Error updating document');
        return reply.code(500).send({ error: 'Failed to update document' });
      }
    },
  );

  // ─── APPROVE DOCUMENT ─────────────────────────────
  fastify.post(
    '/api/organisations/:orgId/documents/:docId/approve',
    {
      preHandler: [
        authenticate,
        extractOrgContext,
        requirePermission('approve_documents'),
      ],
    },
    async (
      request: FastifyRequest<{
        Params: { orgId: string; docId: string };
      }>,
      reply: FastifyReply,
    ) => {
      try {
        const { orgId, docId } = request.params;

        const existing = await db
          .select({ id: generatedDocuments.id, status: generatedDocuments.status })
          .from(generatedDocuments)
          .where(
            and(
              eq(generatedDocuments.id, docId),
              eq(generatedDocuments.organisationId, orgId),
              isNull(generatedDocuments.deletedAt),
            ),
          )
          .limit(1);

        if (existing.length === 0) {
          return reply.code(404).send({ error: 'Document not found' });
        }

        const now = new Date();
        const [approved] = await db
          .update(generatedDocuments)
          .set({
            status: 'approved',
            approvedByUserId: request.user.id,
            approvedAt: now,
            publishedAt: now,
            updatedAt: now,
          })
          .where(eq(generatedDocuments.id, docId))
          .returning();

        return reply.send({ document: approved });
      } catch (error) {
        request.log.error(error, 'Error approving document');
        return reply.code(500).send({ error: 'Failed to approve document' });
      }
    },
  );

  // ─── BATCH GENERATE DOCUMENTS ─────────────────────
  fastify.post(
    '/api/organisations/:orgId/documents/batch-generate',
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
        Body: z.infer<typeof batchGenerateSchema>;
      }>,
      reply: FastifyReply,
    ) => {
      const parsed = batchGenerateSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Validation failed',
          details: parsed.error.flatten(),
        });
      }

      try {
        const { orgId } = request.params;
        const { documents: docRequests } = parsed.data;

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

        // Create placeholder documents in queued status
        const createdDocs = [];

        for (const docReq of docRequests) {
          const [doc] = await db
            .insert(generatedDocuments)
            .values({
              organisationId: orgId,
              documentType: docReq.documentType,
              title: docReq.title,
              content: '',
              metadata: {
                controlId: docReq.controlId || null,
                safeguardId: docReq.safeguardId || null,
                batchGeneration: true,
                queued: true,
              },
              status: 'draft',
              version: 1,
              generatedByUserId: request.user.id,
              relatedControlIds: docReq.controlId ? [docReq.controlId] : [],
              relatedSafeguardIds: docReq.safeguardId ? [docReq.safeguardId] : [],
            })
            .returning();

          createdDocs.push(doc);
        }

        // Generate content asynchronously for each document (fire and forget)
        setImmediate(async () => {
          for (const docReq of docRequests) {
            try {
              let controlTitle = 'General Security';
              let controlDescription = '';
              let safeguardTitle = 'General';
              let safeguardDescription = '';

              if (docReq.safeguardId) {
                const sgRows = await db
                  .select({
                    safeguard: cisSafeguards,
                    control: cisControls,
                  })
                  .from(cisSafeguards)
                  .innerJoin(cisControls, eq(cisSafeguards.controlId, cisControls.id))
                  .where(eq(cisSafeguards.id, docReq.safeguardId))
                  .limit(1);

                if (sgRows.length > 0) {
                  safeguardTitle = sgRows[0].safeguard.title;
                  safeguardDescription = sgRows[0].safeguard.description;
                  controlTitle = sgRows[0].control.title;
                  controlDescription = sgRows[0].control.description;
                }
              } else if (docReq.controlId) {
                const ctrlRows = await db
                  .select()
                  .from(cisControls)
                  .where(eq(cisControls.id, docReq.controlId))
                  .limit(1);

                if (ctrlRows.length > 0) {
                  controlTitle = ctrlRows[0].title;
                  controlDescription = ctrlRows[0].description;
                }
              }

              const ctx: PolicyGenerationContext = {
                organisationName: org.name,
                industry: profile?.industry || org.industry || 'Technology',
                employeeCount: profile?.employeeCount || org.employeeCount || 50,
                regulatoryRequirements: (profile?.regulatoryRequirements as string[]) || [],
                itInfrastructure: profile?.itInfrastructure || 'Not specified',
                riskTolerance: profile?.riskTolerance || 'medium',
                documentType: docReq.documentType,
                controlTitle,
                controlDescription,
                safeguardTitle,
                safeguardDescription,
                existingControls: (profile?.existingControls as string[]) || [],
                additionalContext: docReq.additionalContext,
              };

              const content = await generatePolicySync(ctx);

              // Find the matching created doc by title
              const matchingDoc = createdDocs.find(
                (d) => d.title === docReq.title && d.documentType === docReq.documentType,
              );

              if (matchingDoc) {
                await db
                  .update(generatedDocuments)
                  .set({
                    content,
                    metadata: {
                      controlId: docReq.controlId || null,
                      safeguardId: docReq.safeguardId || null,
                      batchGeneration: true,
                      queued: false,
                    },
                    updatedAt: new Date(),
                  })
                  .where(eq(generatedDocuments.id, matchingDoc.id));
              }
            } catch {
              // Log error but continue with next document
            }
          }
        });

        return reply.code(202).send({
          message: 'Batch generation queued',
          documents: createdDocs,
        });
      } catch (error) {
        request.log.error(error, 'Error queueing batch generation');
        return reply.code(500).send({ error: 'Failed to queue batch generation' });
      }
    },
  );

  // ─── DOCUMENT VERSION HISTORY ─────────────────────
  fastify.get(
    '/api/organisations/:orgId/documents/:docId/versions',
    {
      preHandler: [
        authenticate,
        extractOrgContext,
        requirePermission('view_documents'),
      ],
    },
    async (
      request: FastifyRequest<{
        Params: { orgId: string; docId: string };
      }>,
      reply: FastifyReply,
    ) => {
      try {
        const { orgId, docId } = request.params;

        // Get the current document
        const currentDoc = await db
          .select()
          .from(generatedDocuments)
          .where(
            and(
              eq(generatedDocuments.id, docId),
              eq(generatedDocuments.organisationId, orgId),
              isNull(generatedDocuments.deletedAt),
            ),
          )
          .limit(1);

        if (currentDoc.length === 0) {
          return reply.code(404).send({ error: 'Document not found' });
        }

        // Return the current document as the version history
        // In a full implementation, a separate versions table would track each revision.
        // For now, we return the current document with its version number.
        const doc = currentDoc[0];
        const versions = [
          {
            version: doc.version,
            title: doc.title,
            status: doc.status,
            generatedByUserId: doc.generatedByUserId,
            approvedByUserId: doc.approvedByUserId,
            approvedAt: doc.approvedAt,
            createdAt: doc.createdAt,
            updatedAt: doc.updatedAt,
          },
        ];

        return reply.send({ versions, currentVersion: doc.version });
      } catch (error) {
        request.log.error(error, 'Error fetching document versions');
        return reply.code(500).send({ error: 'Failed to fetch document versions' });
      }
    },
  );
}
