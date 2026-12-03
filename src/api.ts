export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
    signal: init?.signal ?? AbortSignal.timeout(45000),
  });
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    // Reverse proxies can return HTML error pages; never surface their raw contents.
    throw new Error(
      response.ok
        ? 'The server returned an invalid response. Please reload and try again.'
        : `Request failed (${response.status}). Please try again.`,
    );
  }
  if (!response.ok)
    throw new Error(
      typeof body === 'object' && body !== null && 'error' in body && typeof body.error === 'string'
        ? body.error
        : 'The request could not be completed.',
    );
  return body as T;
}
