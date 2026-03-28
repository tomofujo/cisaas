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
  projects,
  tasks,
} from '../db/schema';
import { authenticate } from '../middleware/auth';
import { requirePermission } from '../middleware/rbac';
import { extractOrgContext } from '../middleware/org-context';

const reportParamsSchema = z.object({
  assessmentId: z.string().uuid().optional(),
});

export default async function reportRoutes(fastify: FastifyInstance) {
  // ─── EXECUTIVE REPORT ─────────────────────────────
  fastify.post(
    '/api/organisations/:orgId/reports/executive',
    {
      preHandler: [
        authenticate,
        extractOrgContext,
        requirePermission('view_reports'),
      ],
    },
    async (
      request: FastifyRequest<{
        Params: { orgId: string };
        Body: z.infer<typeof reportParamsSchema>;
      }>,
      reply: FastifyReply,
    ) => {
      const parsed = reportParamsSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Validation failed',
          details: parsed.error.flatten(),
        });
      }

      try {
        const { orgId } = request.params;
        const { assessmentId } = parsed.data;

        // Get organisation info
        const orgRows = await db
          .select()
          .from(organisations)
          .where(eq(organisations.id, orgId))
          .limit(1);

        const org = orgRows[0];

        // Get the latest or specified assessment
        let assessmentConditions = [
          eq(assessments.organisationId, orgId),
          isNull(assessments.deletedAt),
        ];
        if (assessmentId) {
          assessmentConditions.push(eq(assessments.id, assessmentId));
        }

        const assessmentRows = await db
          .select()
          .from(assessments)
          .where(and(...assessmentConditions))
          .orderBy(desc(assessments.createdAt))
          .limit(1);

        if (assessmentRows.length === 0) {
          return reply.code(404).send({ error: 'No assessment found' });
        }

        const assessment = assessmentRows[0];

        // Get all safeguard assessments with control info
        const sgAssessments = await db
          .select({
            sga: safeguardAssessments,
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
              eq(safeguardAssessments.assessmentId, assessment.id),
              isNull(safeguardAssessments.deletedAt),
            ),
          )
          .orderBy(cisSafeguards.safeguardNumber);

        // Calculate control-level scores
        const controlScores = new Map<
          string,
          {
            controlNumber: number;
            title: string;
            totalSafeguards: number;
            assessedCount: number;
            implementedCount: number;
            partialCount: number;
            notImplementedCount: number;
            averageScore: number;
          }
        >();

        for (const row of sgAssessments) {
          const controlId = row.control.id;
          const entry = controlScores.get(controlId) || {
            controlNumber: row.control.controlNumber,
            title: row.control.title,
            totalSafeguards: 0,
            assessedCount: 0,
            implementedCount: 0,
            partialCount: 0,
            notImplementedCount: 0,
            averageScore: 0,
          };

          entry.totalSafeguards++;

          if (row.sga.status !== 'not_assessed' && row.sga.status !== 'not_applicable') {
            entry.assessedCount++;
            if (row.sga.status === 'fully_implemented') entry.implementedCount++;
            if (row.sga.status === 'partially_implemented') entry.partialCount++;
            if (row.sga.status === 'not_implemented') entry.notImplementedCount++;
          }

          if (row.sga.score) {
            const currentTotal = entry.averageScore * (entry.assessedCount - 1);
            entry.averageScore = (currentTotal + parseFloat(row.sga.score)) / entry.assessedCount;
          }

          controlScores.set(controlId, entry);
        }

        // Overall stats
        const totalSafeguards = sgAssessments.length;
        const assessed = sgAssessments.filter(
          (r) => r.sga.status !== 'not_assessed' && r.sga.status !== 'not_applicable',
        ).length;
        const fullyImplemented = sgAssessments.filter(
          (r) => r.sga.status === 'fully_implemented',
        ).length;
        const partiallyImplemented = sgAssessments.filter(
          (r) => r.sga.status === 'partially_implemented',
        ).length;

        const overallScore =
          assessed > 0
            ? sgAssessments
                .filter((r) => r.sga.score)
                .reduce((sum, r) => sum + parseFloat(r.sga.score!), 0) / assessed
            : 0;

        return reply.send({
          report: {
            type: 'executive',
            generatedAt: new Date().toISOString(),
            organisation: {
              name: org.name,
              industry: org.industry,
            },
            assessment: {
              name: assessment.name,
              targetImplementationGroup: assessment.targetImplementationGroup,
              status: assessment.status,
              createdAt: assessment.createdAt,
            },
            summary: {
              overallScore: Math.round(overallScore * 100) / 100,
              totalSafeguards,
              assessed,
              fullyImplemented,
              partiallyImplemented,
              completionPercentage:
                totalSafeguards > 0
                  ? Math.round((fullyImplemented / totalSafeguards) * 10000) / 100
                  : 0,
            },
            controlScores: Array.from(controlScores.values()).sort(
              (a, b) => a.controlNumber - b.controlNumber,
            ),
          },
        });
      } catch (error) {
        request.log.error(error, 'Error generating executive report');
        return reply.code(500).send({ error: 'Failed to generate report' });
      }
    },
  );

  // ─── DETAILED REPORT ──────────────────────────────
  fastify.post(
    '/api/organisations/:orgId/reports/detailed',
    {
      preHandler: [
        authenticate,
        extractOrgContext,
        requirePermission('view_reports'),
      ],
    },
    async (
      request: FastifyRequest<{
        Params: { orgId: string };
        Body: z.infer<typeof reportParamsSchema>;
      }>,
      reply: FastifyReply,
    ) => {
      const parsed = reportParamsSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Validation failed',
          details: parsed.error.flatten(),
        });
      }

      try {
        const { orgId } = request.params;
        const { assessmentId } = parsed.data;

        // Get organisation
        const orgRows = await db
          .select()
          .from(organisations)
          .where(eq(organisations.id, orgId))
          .limit(1);

        const org = orgRows[0];

        // Get assessment
        let assessmentConditions = [
          eq(assessments.organisationId, orgId),
          isNull(assessments.deletedAt),
        ];
        if (assessmentId) {
          assessmentConditions.push(eq(assessments.id, assessmentId));
        }

        const assessmentRows = await db
          .select()
          .from(assessments)
          .where(and(...assessmentConditions))
          .orderBy(desc(assessments.createdAt))
          .limit(1);

        if (assessmentRows.length === 0) {
          return reply.code(404).send({ error: 'No assessment found' });
        }

        const assessment = assessmentRows[0];

        // Get all safeguard assessments with full details
        const sgAssessments = await db
          .select({
            sga: safeguardAssessments,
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
              eq(safeguardAssessments.assessmentId, assessment.id),
              isNull(safeguardAssessments.deletedAt),
            ),
          )
          .orderBy(cisSafeguards.safeguardNumber);

        // Get related projects and tasks
        const orgProjects = await db
          .select()
          .from(projects)
          .where(
            and(
              eq(projects.organisationId, orgId),
              eq(projects.assessmentId, assessment.id),
              isNull(projects.deletedAt),
            ),
          );

        const projectIds = orgProjects.map((p) => p.id);
        let orgTasks: typeof tasks.$inferSelect[] = [];

        if (projectIds.length > 0) {
          for (const pid of projectIds) {
            const pTasks = await db
              .select()
              .from(tasks)
              .where(
                and(eq(tasks.projectId, pid), isNull(tasks.deletedAt)),
              );
            orgTasks.push(...pTasks);
          }
        }

        // Group by control
        const controlMap = new Map<
          string,
          {
            control: typeof cisControls.$inferSelect;
            safeguards: Array<{
              safeguard: typeof cisSafeguards.$inferSelect;
              assessment: typeof safeguardAssessments.$inferSelect;
            }>;
          }
        >();

        for (const row of sgAssessments) {
          const controlId = row.control.id;
          const entry = controlMap.get(controlId) || {
            control: row.control,
            safeguards: [],
          };
          entry.safeguards.push({
            safeguard: row.safeguard,
            assessment: row.sga,
          });
          controlMap.set(controlId, entry);
        }

        return reply.send({
          report: {
            type: 'detailed',
            generatedAt: new Date().toISOString(),
            organisation: {
              name: org.name,
              industry: org.industry,
              employeeCount: org.employeeCount,
            },
            assessment: {
              id: assessment.id,
              name: assessment.name,
              targetImplementationGroup: assessment.targetImplementationGroup,
              status: assessment.status,
              startDate: assessment.startDate,
              targetCompletionDate: assessment.targetCompletionDate,
              createdAt: assessment.createdAt,
              overallScore: assessment.overallScore,
            },
            controls: Array.from(controlMap.values())
              .sort((a, b) => a.control.controlNumber - b.control.controlNumber)
              .map((entry) => ({
                controlNumber: entry.control.controlNumber,
                title: entry.control.title,
                description: entry.control.description,
                safeguards: entry.safeguards.map((sg) => ({
                  safeguardNumber: sg.safeguard.safeguardNumber,
                  title: sg.safeguard.title,
                  description: sg.safeguard.description,
                  assetType: sg.safeguard.assetType,
                  securityFunction: sg.safeguard.securityFunction,
                  ig1: sg.safeguard.implementationGroup1,
                  ig2: sg.safeguard.implementationGroup2,
                  ig3: sg.safeguard.implementationGroup3,
                  status: sg.assessment.status,
                  score: sg.assessment.score,
                  notes: sg.assessment.notes,
                  remediationPlan: sg.assessment.remediationPlan,
                  targetDate: sg.assessment.targetDate,
                  assessedAt: sg.assessment.assessedAt,
                })),
              })),
            projects: orgProjects.map((p) => ({
              id: p.id,
              name: p.name,
              status: p.status,
              priority: p.priority,
              taskCount: orgTasks.filter((t) => t.projectId === p.id).length,
              completedTasks: orgTasks.filter(
                (t) => t.projectId === p.id && t.status === 'done',
              ).length,
            })),
          },
        });
      } catch (error) {
        request.log.error(error, 'Error generating detailed report');
        return reply.code(500).send({ error: 'Failed to generate report' });
      }
    },
  );

  // ─── AUDITOR EXPORT ───────────────────────────────
  fastify.post(
    '/api/organisations/:orgId/reports/auditor-export',
    {
      preHandler: [
        authenticate,
        extractOrgContext,
        requirePermission('export_reports'),
      ],
    },
    async (
      request: FastifyRequest<{
        Params: { orgId: string };
        Body: z.infer<typeof reportParamsSchema>;
      }>,
      reply: FastifyReply,
    ) => {
      const parsed = reportParamsSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Validation failed',
          details: parsed.error.flatten(),
        });
      }

      try {
        const { orgId } = request.params;
        const { assessmentId } = parsed.data;

        // Get organisation
        const orgRows = await db
          .select()
          .from(organisations)
          .where(eq(organisations.id, orgId))
          .limit(1);

        const org = orgRows[0];

        // Get assessment
        let assessmentConditions = [
          eq(assessments.organisationId, orgId),
          isNull(assessments.deletedAt),
        ];
        if (assessmentId) {
          assessmentConditions.push(eq(assessments.id, assessmentId));
        }

        const assessmentRows = await db
          .select()
          .from(assessments)
          .where(and(...assessmentConditions))
          .orderBy(desc(assessments.createdAt))
          .limit(1);

        if (assessmentRows.length === 0) {
          return reply.code(404).send({ error: 'No assessment found' });
        }

        const assessment = assessmentRows[0];

        // Get all safeguard assessments
        const sgAssessments = await db
          .select({
            sga: safeguardAssessments,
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
              eq(safeguardAssessments.assessmentId, assessment.id),
              isNull(safeguardAssessments.deletedAt),
            ),
          )
          .orderBy(cisSafeguards.safeguardNumber);

        // Generate CSV-compatible data structure for auditor export
        const exportRows = sgAssessments.map((row) => ({
          controlNumber: row.control.controlNumber,
          controlTitle: row.control.title,
          safeguardNumber: row.safeguard.safeguardNumber,
          safeguardTitle: row.safeguard.title,
          assetType: row.safeguard.assetType,
          securityFunction: row.safeguard.securityFunction,
          ig1: row.safeguard.implementationGroup1,
          ig2: row.safeguard.implementationGroup2,
          ig3: row.safeguard.implementationGroup3,
          status: row.sga.status,
          score: row.sga.score,
          notes: row.sga.notes,
          remediationPlan: row.sga.remediationPlan,
          targetDate: row.sga.targetDate,
          assessedAt: row.sga.assessedAt,
        }));

        // Build CSV
        const csvHeaders = [
          'Control Number',
          'Control Title',
          'Safeguard Number',
          'Safeguard Title',
          'Asset Type',
          'Security Function',
          'IG1',
          'IG2',
          'IG3',
          'Status',
          'Score',
          'Notes',
          'Remediation Plan',
          'Target Date',
          'Assessed At',
        ];

        const csvRows = exportRows.map((row) =>
          [
            row.controlNumber,
            `"${(row.controlTitle || '').replace(/"/g, '""')}"`,
            row.safeguardNumber,
            `"${(row.safeguardTitle || '').replace(/"/g, '""')}"`,
            row.assetType,
            row.securityFunction,
            row.ig1 ? 'Yes' : 'No',
            row.ig2 ? 'Yes' : 'No',
            row.ig3 ? 'Yes' : 'No',
            row.status,
            row.score || '',
            `"${(row.notes || '').replace(/"/g, '""')}"`,
            `"${(row.remediationPlan || '').replace(/"/g, '""')}"`,
            row.targetDate ? new Date(row.targetDate).toISOString() : '',
            row.assessedAt ? new Date(row.assessedAt).toISOString() : '',
          ].join(','),
        );

        const csv = [csvHeaders.join(','), ...csvRows].join('\n');

        return reply.send({
          export: {
            type: 'auditor',
            format: 'csv',
            generatedAt: new Date().toISOString(),
            organisation: org.name,
            assessment: assessment.name,
            targetImplementationGroup: assessment.targetImplementationGroup,
            data: csv,
            rows: exportRows,
            summary: {
              totalSafeguards: exportRows.length,
              fullyImplemented: exportRows.filter(
                (r) => r.status === 'fully_implemented',
              ).length,
              partiallyImplemented: exportRows.filter(
                (r) => r.status === 'partially_implemented',
              ).length,
              notImplemented: exportRows.filter(
                (r) => r.status === 'not_implemented',
              ).length,
              notAssessed: exportRows.filter(
                (r) => r.status === 'not_assessed',
              ).length,
              notApplicable: exportRows.filter(
                (r) => r.status === 'not_applicable',
              ).length,
            },
          },
        });
      } catch (error) {
        request.log.error(error, 'Error generating auditor export');
        return reply.code(500).send({ error: 'Failed to generate export' });
      }
    },
  );
}
