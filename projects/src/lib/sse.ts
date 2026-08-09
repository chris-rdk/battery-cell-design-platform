/** Parse SSE `data:` lines from a streaming Response body with cross-chunk buffering. */

export type SSEHandlers = {
  onContent?: (content: string) => void;
  onSkillResult?: (payload: Record<string, unknown>) => void;
  onError?: (error: string) => void;
};

export async function consumeAgentSSE(
  body: ReadableStream<Uint8Array>,
  handlers: SSEHandlers
): Promise<void> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      if (!line.startsWith('data: ')) continue;
      const data = line.slice(6).trim();
      if (!data || data === '[DONE]') continue;

      try {
        const parsed = JSON.parse(data) as Record<string, unknown>;
        if (parsed.type === 'skill_result') {
          handlers.onSkillResult?.(parsed);
          continue;
        }
        if (typeof parsed.error === 'string') {
          handlers.onError?.(parsed.error);
          continue;
        }
        if (typeof parsed.content === 'string' && parsed.content) {
          handlers.onContent?.(parsed.content);
        }
      } catch {
        // skip malformed JSON fragments
      }
    }
  }
}
