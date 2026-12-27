import type { POIItem } from '../../domain/places.ts';
import type { AgentChatMessage, AgentFunctionCall } from './chat.ts';
import { ApiClientError, apiRequest } from '../../api/apiClient.ts';
import { parseAgentMessageLocally } from './agentFallback.ts';

export interface AgentChatResponse {
  reply: string;
  functionCalls: AgentFunctionCall[];
  fallback?: boolean;
  error?: string;
}

/**
 * Local commands stay on device. Only include history from this opt-in session.
 */
export async function sendAgentMessage(
  message: string,
  history: AgentChatMessage[],
  places: POIItem[],
  onlineSession: symbol | null = null
): Promise<AgentChatResponse> {
  if (onlineSession === null) return parseAgentMessageLocally(message, places);
  const formattedHistory = history.filter(item => item.onlineSession === onlineSession && item.content.trim()).slice(-6).map((item) => ({
    role: item.role,
    content: item.content.slice(0, 2000),
  }));

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await apiRequest<AgentChatResponse>('/api/agent/chat', {
      method: 'POST',
      signal: controller.signal,
      body: JSON.stringify({
        message,
        history: formattedHistory,
      }),
    });

    if (
      response.fallback ||
      typeof response.reply !== 'string' ||
      !Array.isArray(response.functionCalls) ||
      (!response.reply.trim() && response.functionCalls.length === 0)
    ) {
      return parseAgentMessageLocally(message, places);
    }

    return response;
  } catch (error: unknown) {
    if (
      error instanceof ApiClientError &&
      (error.offlineFallback ||
        error.status === 404 ||
        error.status === 429 ||
        error.status >= 500)
    ) {
      return parseAgentMessageLocally(message, places);
    }

    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}
