import { createOpenAI } from '@ai-sdk/openai';
import { z } from 'zod';
import type { Knowledge } from './lib/squeak/knowledge.ts';
import { answerSqueak } from './lib/squeak/model.ts';
import {
  chatUrl,
  knowledgePath,
  requestSchema,
  sourceSchema,
} from './lib/squeak/protocol.ts';

type Env = Cloudflare.Env & { OPENAI_API_KEY?: string };
const maxBodyBytes = 80 * 1024;
const knowledgeSchema: z.ZodType<Knowledge> = z.object({
  facts: z.array(
    z.object({
      id: z.string(),
      text: z.string(),
      sourceIds: z.array(z.string()),
    }),
  ),
  sources: z.record(z.string(), sourceSchema),
});

function json(body: unknown, status = 200, headers?: Record<string, string>) {
  return Response.json(body, {
    status,
    headers: { 'cache-control': 'no-store', ...headers },
  });
}

async function readRequest(request: Request): Promise<unknown> {
  if (!request.body) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBodyBytes) {
        await reader.cancel();
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

async function chat(request: Request, env: Env, url: URL): Promise<Response> {
  if (request.method !== 'POST')
    return json({ error: 'method' }, 405, { allow: 'POST' });
  const origin = request.headers.get('origin');
  if (origin && origin !== url.origin) return json({ error: 'origin' }, 403);
  if (
    request.headers.get('content-type')?.split(';')[0]?.trim() !==
    'application/json'
  ) {
    return json({ error: 'invalid' }, 415);
  }
  const input = requestSchema.safeParse(await readRequest(request));
  if (!input.success) return json({ error: 'invalid' }, 400);
  if (!env.OPENAI_API_KEY) return json({ error: 'unavailable' }, 503);

  try {
    const limitKey = request.headers.get('CF-Connecting-IP') ?? 'local';
    if (!(await env.SQUEAK_RATE_LIMIT.limit({ key: limitKey })).success) {
      return json({ error: 'rateLimit' }, 429, { 'retry-after': '60' });
    }
    const asset = await env.ASSETS.fetch(new URL(knowledgePath, url));
    if (!asset.ok) throw new Error('Knowledge asset unavailable');
    const knowledge = knowledgeSchema.parse(await asset.json());
    const openai = createOpenAI({
      apiKey: env.OPENAI_API_KEY,
      baseURL: 'https://api.openai.com/v1',
    });
    const reply = await answerSqueak(
      openai.responses(env.SQUEAK_MODEL),
      input.data,
      knowledge,
      AbortSignal.timeout(18_000),
    );
    return json(reply);
  } catch (error) {
    console.error('squeak_chat_failed', {
      name: error instanceof Error ? error.name : 'UnknownError',
    });
    return json({ error: 'unavailable' }, 502);
  }
}

export default {
  fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === chatUrl || url.pathname === chatUrl + '/')
      return chat(request, env, url);
    return env.ASSETS.fetch(request);
  },
};
