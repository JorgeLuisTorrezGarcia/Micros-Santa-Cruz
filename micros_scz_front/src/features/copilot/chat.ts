export interface AgentFunctionCall {
  name: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  args: Record<string, any>;
}

export interface AgentChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: number;
  onlineSession?: symbol | null;
  functionCalls?: AgentFunctionCall[];
  actionExecuted?: boolean;
}
