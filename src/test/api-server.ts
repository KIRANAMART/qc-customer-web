import { vi } from 'vitest';
import { jsonResponse } from './render-with-query';

type Answer = Response | ((body: unknown) => Response | Promise<Response>);

/** Stands in for our own /api/* routes: "POST places/search" -> answer. */
export function stubApi(answers: Record<string, Answer>) {
  const calls: { route: string; body: unknown }[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit = {}) => {
      const route = `${init.method ?? 'GET'} ${url.replace('/api/', '')}`;
      const body: unknown = init.body ? JSON.parse(String(init.body)) : undefined;
      calls.push({ route, body });
      const answer = answers[route];
      if (!answer) return jsonResponse(404, { code: 'NOT_FOUND', message: route });
      return answer instanceof Response ? answer.clone() : answer(body);
    })
  );
  return calls;
}
