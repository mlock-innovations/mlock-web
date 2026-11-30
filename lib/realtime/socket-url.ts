/**
 * The address of the live connection: the API's own address with http(s) turned into ws(s), plus "/ws".
 * For example https://api.example.com/ becomes wss://api.example.com/ws.
 */
export function buildSocketUrl(apiBaseUrl: string): string {
  return `${apiBaseUrl.replace(/\/+$/, '').replace(/^http/, 'ws')}/ws`;
}
