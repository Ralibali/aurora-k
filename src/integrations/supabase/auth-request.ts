const AUTH_REQUEST_TIMEOUT_MS = 20_000;

export function authRequestSignal(timeoutMs = AUTH_REQUEST_TIMEOUT_MS): AbortSignal {
  if (typeof AbortSignal.timeout === 'function') return AbortSignal.timeout(timeoutMs);
  const controller = new AbortController();
  setTimeout(() => controller.abort(), timeoutMs);
  return controller.signal;
}

export function withTokenRequestDeadline(projectUrl: string, timeoutMs = AUTH_REQUEST_TIMEOUT_MS): typeof fetch {
  const tokenEndpoint = new URL('auth/v1/token', projectUrl.replace(/\/+$/, '') + '/').href + '?';
  return (input, init) => {
    // Auth JS sends token grants as URL strings without an AbortSignal. Abort
    // the actual fetch, including body reads, before offering another attempt.
    if (typeof input === 'string' && input.startsWith(tokenEndpoint) && !init?.signal) {
      return fetch(input, { ...init, signal: authRequestSignal(timeoutMs) });
    }
    return fetch(input, init);
  };
}
