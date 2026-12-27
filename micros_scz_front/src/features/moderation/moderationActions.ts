import type { ModerationQueue } from '../../api/moderation.ts';

export const moderationActions = {
  approvePlace: ['place', 'public_approved'],
  rejectPlace: ['place', 'rejected'],
  approveCategory: ['category', 'approved'],
  rejectCategory: ['category', 'rejected'],
  publishBusiness: ['business', 'public_approved'],
  rejectBusiness: ['business', 'rejected'],
  archiveBusiness: ['business', 'archived'],
  approveRevision: ['business_revision', 'approved'],
  rejectRevision: ['business_revision', 'rejected'],
  resolveFeedback: ['feedback', 'resolved'],
  reviewComplaint: ['complaint', 'reviewed'],
  resolveComplaint: ['complaint', 'resolved'],
} as const;

export type ModerationAction = keyof typeof moderationActions;
export type ModerationSection = 'places' | 'businesses' | 'categories' | 'feedback' | 'complaints';

export interface QueueProps {
  queue: ModerationQueue | null;
  onAction: (action: ModerationAction, id: string, label: string) => void;
}
