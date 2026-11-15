/**
 * The login token, or a clear error. Screens only ask the server once they have a token (`enabled: ready`), so
 * this can never fire in normal use; it exists so the code never has to write `token!`, and so a request is
 * never sent with an empty token if that guarantee is ever broken.
 */
export function requireToken(token: string | null | undefined): string {
  if (typeof token !== 'string' || token === '') throw new Error('Not signed in');
  return token;
}
