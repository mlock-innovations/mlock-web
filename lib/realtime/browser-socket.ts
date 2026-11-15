import type { SocketLike } from './booking-socket';

/** Wraps the browser's WebSocket in the small shape the connection manager uses. */
export function openBrowserSocket(url: string): SocketLike {
  const ws = new WebSocket(url);
  return {
    get readyState() {
      return ws.readyState;
    },
    send: (data) => ws.send(data),
    close: () => ws.close(),
    listen: (handlers) => {
      ws.onopen = () => handlers.onopen();
      ws.onmessage = (event: MessageEvent<unknown>) => handlers.onmessage(event.data);
      ws.onclose = (event) => handlers.onclose(event.code);
      // A close always follows an error, and that is where reconnecting is decided.
      ws.onerror = () => undefined;
    },
  };
}
