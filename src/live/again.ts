// A request that got no answer is sent again. Every request of a mini app can be, without harm: the backend takes
// one that arrives twice as one (a join carries a number of its own, a change carries a count).

interface Answer { ok: boolean; errors: { code: string }[] }

/** What means «no answer», as opposed to the backend saying no: the network, a timeout, or a backend busy with another request. */
const NO_ANSWER = new Set(['network_error', 'request_timeout', 'http_error', 'invalid_json', 'invalid_response', 'busy', 'internal_error']);
const TRIES = 3;

/** Whether a response is no answer at all: worth asking again. A refusal is an answer. */
export const unanswered = (response: Answer) => !response.ok && NO_ANSWER.has(response.errors[0]?.code ?? '');

/** Asks, and asks again while there is no answer, up to `tries` times. Gives back the last response. */
export async function again<T extends Answer>(ask: () => Promise<T>, tries = TRIES): Promise<T> {
  let response = await ask();
  for (let attempt = 1; attempt < tries && unanswered(response); attempt++) response = await ask();
  return response;
}
