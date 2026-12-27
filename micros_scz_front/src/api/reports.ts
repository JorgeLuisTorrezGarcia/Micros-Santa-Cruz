import { apiRequest } from './apiClient.ts';
import type {
  CreateTransportComplaintPayload,
  FeedbackCategory,
  FeedbackItem,
  FeedbackTargetType,
} from '../domain/reports.ts';

export interface CreateFeedbackPayload {
  targetType: FeedbackTargetType;
  targetRef?: string | null;
  rating: number;
  category: FeedbackCategory;
  comment: string;
}

export async function submitFeedback(
  payload: CreateFeedbackPayload
): Promise<FeedbackItem> {
  const res = await apiRequest<{ feedback: FeedbackItem }>('/api/feedback', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.feedback;
}

export async function submitTransportComplaint(
  payload: CreateTransportComplaintPayload
): Promise<{ id: string; status: 'open'; createdAt: string }> {
  const res = await apiRequest<{
    complaint: { id: string; status: 'open'; createdAt: string };
  }>('/api/complaints', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.complaint;
}
