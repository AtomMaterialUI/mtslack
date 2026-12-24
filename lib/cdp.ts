import type { Readable, Writable } from 'node:stream';

export interface CdpEvent {
  method: string;
  // Depends on the method: the protocol is not typed here
  params: any;
  sessionId?: string;
}

export type Send = (method: string, params?: object, sessionId?: string) => Promise<any>;

/**
 * Chrome DevTools Protocol over Slack's debugging pipe: NUL-terminated JSON messages.
 */
export function connect(toSlack: Writable, fromSlack: Readable, onEvent: (event: CdpEvent) => void): Send {
  const pending = new Map<
    number,
    {
      resolve: (result: unknown) => void;
      reject: (error: Error) => void;
    }
  >();
  let lastId = 0;
  let buffer = '';

  toSlack.on('error', () => {}); // Slack closing the pipe is reported by the process exit
  fromSlack.setEncoding('utf8');
  fromSlack.on('data', (chunk) => {
    const parts = (buffer + chunk).split('\0');

    buffer = parts.pop()!;

    for (const message of parts.map((part) => JSON.parse(part))) {
      if (!message.id) {
        onEvent(message);
        continue;
      }

      const request = pending.get(message.id);

      pending.delete(message.id);
      if (message.error) {
        request?.reject(new Error(message.error.message));
      } else {
        request?.resolve(message.result);
      }
    }
  });

  return (method, params = {}, sessionId) => {
    return new Promise((resolve, reject) => {
      pending.set(++lastId, {
        resolve,
        reject,
      });
      toSlack.write(
        `${JSON.stringify({
          id: lastId,
          method,
          params,
          sessionId,
        })}\0`
      );
    });
  };
}
