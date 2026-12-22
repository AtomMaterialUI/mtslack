/**
 * Chrome DevTools Protocol over Slack's debugging pipe: NUL-terminated JSON messages.
 */
export function connect(toSlack, fromSlack, onEvent) {
  const pending = new Map();
  let lastId = 0;
  let buffer = '';

  toSlack.on('error', () => {}); // Slack closing the pipe is reported by the process exit
  fromSlack.setEncoding('utf8');
  fromSlack.on('data', (chunk) => {
    const parts = (buffer + chunk).split('\0');
    buffer = parts.pop();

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

  return (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      pending.set(++lastId, { resolve, reject });
      toSlack.write(`${JSON.stringify({ id: lastId, method, params, sessionId })}\0`);
    });
}
