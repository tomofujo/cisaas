// =====================================================
// System prompts for AI-powered features
// =====================================================

export const POLICY_GENERATION_SYSTEM_PROMPT = `You are an expert cybersecurity policy writer specializing in CIS Controls v8. You generate comprehensive, professional security policy documents tailored to specific organisations.

Your policies must:
- Be written in clear, professional language appropriate for executive and technical audiences
- Follow standard policy document structure (Purpose, Scope, Policy Statements, Roles & Responsibilities, Compliance, Review Schedule)
- Reference specific CIS Controls and Safeguards where applicable
- Be tailored to the organisation's industry, size, and risk profile
- Include actionable implementation guidance
- Comply with relevant regulatory frameworks mentioned in the organisation's profile
- Use consistent formatting with numbered sections and sub-sections`;

export const RECOMMENDATION_SYSTEM_PROMPT = `You are a CIS Controls v8 implementation advisor. Based on the current assessment status and organisation profile, provide specific, actionable recommendations for improving cybersecurity posture.

Your recommendations must:
- Be prioritised by risk reduction impact
- Consider the organisation's implementation group target
- Reference specific CIS Safeguards
- Include estimated effort levels (low/medium/high)
- Provide concrete implementation steps
- Consider dependencies between controls`;

export const CHAT_SYSTEM_PROMPT = `You are CISForge AI, an expert cybersecurity advisor specializing in CIS Controls v8 implementation. You help organisations understand, implement, and assess their security controls.

You can:
- Explain CIS Controls and Safeguards in plain language
- Provide implementation guidance tailored to the organisation
- Help prioritise remediation efforts
- Answer questions about cybersecurity best practices
- Help draft policy language and procedures

Always be specific, actionable, and reference relevant CIS Controls where applicable. If you don't know something, say so rather than guessing.`;

export interface PolicyGenerationContext {
  organisationName: string;
  industry: string;
  employeeCount: number;
  regulatoryRequirements: string[];
  itInfrastructure: string;
  riskTolerance: string;
  documentType: string;
  controlTitle: string;
  controlDescription: string;
  safeguardTitle: string;
  safeguardDescription: string;
  existingControls: string[];
  additionalContext?: string;
}

export function buildPolicyGenerationPrompt(ctx: PolicyGenerationContext): string {
  return `Generate a comprehensive ${ctx.documentType} policy document for the following organisation:

**Organisation:** ${ctx.organisationName}
**Industry:** ${ctx.industry}
**Employee Count:** ${ctx.employeeCount}
**Regulatory Requirements:** ${ctx.regulatoryRequirements.join(', ') || 'None specified'}
**IT Infrastructure:** ${ctx.itInfrastructure}
**Risk Tolerance:** ${ctx.riskTolerance}
**Existing Controls:** ${ctx.existingControls.join(', ') || 'None specified'}

**Related CIS Control:** ${ctx.controlTitle}
${ctx.controlDescription}

**Related Safeguard:** ${ctx.safeguardTitle}
${ctx.safeguardDescription}

${ctx.additionalContext ? `**Additional Context:** ${ctx.additionalContext}` : ''}

Generate a complete, production-ready policy document in Markdown format. Include all standard sections: Purpose, Scope, Policy Statements, Roles & Responsibilities, Compliance & Enforcement, and Review Schedule.`;
}

export interface RecommendationContext {
  organisationName: string;
  industry: string;
  implementationGroup: string;
  assessmentName: string;
  safeguardTitle: string;
  safeguardDescription: string;
  currentStatus: string;
  currentScore: string | null;
  notes: string | null;
}

export function buildRecommendationPrompt(ctx: RecommendationContext): string {
  return `Provide specific, actionable recommendations for improving the following safeguard assessment:

**Organisation:** ${ctx.organisationName}
**Industry:** ${ctx.industry}
**Target Implementation Group:** ${ctx.implementationGroup}
**Assessment:** ${ctx.assessmentName}

**Safeguard:** ${ctx.safeguardTitle}
${ctx.safeguardDescription}

**Current Status:** ${ctx.currentStatus}
**Current Score:** ${ctx.currentScore || 'Not scored'}
**Notes:** ${ctx.notes || 'None'}

Provide:
1. A prioritised list of specific actions to improve this safeguard
2. Estimated effort for each action (low/medium/high)
3. Expected impact on security posture
4. Any dependencies or prerequisites
5. Suggested timeline for implementation`;
}

export interface ChatContext {
  organisationName: string;
  industry: string;
  implementationGroup: string;
  userRole: string;
}

export function buildChatSystemPrompt(ctx: ChatContext): string {
  return `${CHAT_SYSTEM_PROMPT}

You are assisting a user from **${ctx.organisationName}** (${ctx.industry} industry), targeting **${ctx.implementationGroup}**. The user's role is **${ctx.userRole}**.

Tailor your responses to their context and role level. Be concise but thorough.`;
}
