import { z } from 'zod';
export const profileIdSchema = z.enum(['dental', 'lettings']);
export const actionSchema = z.enum([
  'PROPOSE_SLOTS',
  'REQUEST_DETAILS',
  'ESCALATE_TO_HUMAN',
  'ANSWER_FROM_RULES',
]);
export const intentSchema = z.enum(['booking', 'pricing', 'hours', 'policy', 'urgent', 'unknown']);
export const urgencySchema = z.enum(['low', 'medium', 'high']);
export const inquirySchema = z
  .object({ profileId: profileIdSchema, message: z.string().trim().min(3).max(4000) })
  .strict();
export const reviewSchema = z
  .object({
    version: z.number().int().positive(),
    decision: z.enum(['approve', 'escalate']),
    acknowledgeRisk: z.boolean().default(false),
    draft: z.string().trim().min(10).max(6000),
  })
  .strict();
export const adviceSchema = z
  .object({
    intent: intentSchema,
    urgency: urgencySchema,
    confidence: z.number().min(0).max(1),
    action: actionSchema,
    ruleIds: z.array(z.string()).max(12),
    draft: z.string().min(10).max(4000),
  })
  .strict();
export type ProfileId = z.infer<typeof profileIdSchema>;
export type Action = z.infer<typeof actionSchema>;
export type Intent = z.infer<typeof intentSchema>;
export type Urgency = z.infer<typeof urgencySchema>;
export interface Rule {
  id: string;
  label: string;
  text: string;
  category: 'hours' | 'pricing' | 'booking' | 'safety';
}
export interface Profile {
  id: ProfileId;
  name: string;
  business: string;
  description: string;
  initials: string;
  rules: Rule[];
  samples: { label: string; message: string }[];
}
export interface TraceStep {
  title: string;
  detail: string;
  state: 'pass' | 'review' | 'fallback';
  ruleIds: string[];
}
export interface TriageRun {
  id: string;
  createdAt: string;
  updatedAt: string;
  profileId: ProfileId;
  message: string;
  intent: Intent;
  urgency: Urgency;
  confidence: number;
  action: Action;
  draft: string;
  requiresApproval: boolean;
  reasons: string[];
  matchedRuleIds: string[];
  trace: TraceStep[];
  provider: 'rules' | 'llm-assisted' | 'fallback';
  status: 'pending' | 'approved' | 'escalated';
  version: number;
}
