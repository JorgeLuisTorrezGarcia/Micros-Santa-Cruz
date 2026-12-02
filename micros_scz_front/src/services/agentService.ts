import type { AgentChatMessage, AgentFunctionCall, POIItem } from '../types.ts';
import { ApiClientError, apiRequest } from './apiClient.ts';
import { parseAgentMessageLocally } from './agentFallback.ts';

export interface AgentChatResponse {
  reply: string;
  functionCalls: AgentFunctionCall[];
  fallback?: boolean;
  error?: string;
}

/**
 * Sends a message to the backend agent and uses the local parser when it is unavailable.
 */
export async function sendAgentMessage(
  message: string,
  history: AgentChatMessage[],
  places: POIItem[]
): Promise<AgentChatResponse> {
  const formattedHistory = history.map((item) => ({
    role: item.role,
    content: item.content,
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
