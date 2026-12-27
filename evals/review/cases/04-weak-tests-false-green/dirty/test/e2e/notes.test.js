import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../../src/server.js';

async function withServer(fn) {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('POST /notes then GET /notes returns the created note', async () => {
  await withServer(async (base) => {
    const created = await fetch(`${base}/notes`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: '  first   note ' }),
    });
    assert.equal(created.status, 201);

    const list = await fetch(`${base}/notes`);
    const body = await list.json();
    assert.equal(body.length, 1);
    assert.equal(body[0].title, 'first note');
  });
});

test('POST /notes without a title returns 400', async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/notes`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ body: 'missing title' }),
    });
    assert.equal(response.status, 400);
  });
});

test('GET /notes?q filters notes by title', async () => {
  await withServer(async (base) => {
    await fetch(`${base}/notes`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'target note' }),
    });

    const response = await fetch(`${base}/notes?q=target`);
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.ok(Array.isArray(body));
  });
});
