// Test protokołu mt-czat bez zależności zewnętrznych.
// Uruchom: node tools/czat-worker/test.mjs   (Node 22.13+ / 24 — używa wbudowanego node:sqlite)
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import worker, { ChatRoom } from './worker.js';

// --- Atrapa ctx.storage.sql (Cloudflare) na wbudowanym SQLite ---
function fakeSql() {
  const db = new DatabaseSync(':memory:');
  return {
    exec(query, ...params) {
      let rows = [];
      if (params.length === 0 && query.trim().replace(/;\s*$/, '').includes(';')) {
        db.exec(query); // wiele instrukcji (schemat)
      } else {
        const st = db.prepare(query);
        rows = /^\s*(SELECT|INSERT[\s\S]*RETURNING)/i.test(query) ? st.all(...params) : (st.run(...params), []);
      }
      rows = rows.map(r => ({ ...r }));
      return {
        toArray: () => rows,
        one: () => { if (rows.length !== 1) throw new Error('expected one row'); return rows[0]; },
        [Symbol.iterator]: () => rows[Symbol.iterator](),
      };
    },
  };
}

// --- Atrapa env.CHAT (namespace Durable Objects) ---
let clock = 1_700_000_000_000;
const rooms = new Map();
const env = {
  CHAT: {
    idFromName: name => ({ name }),
    get: id => {
      if (!rooms.has(id.name)) {
        const r = new ChatRoom({ storage: { sql: fakeSql() } }, {});
        r.now = () => clock;
        rooms.set(id.name, r);
      }
      const r = rooms.get(id.name);
      return { fetch: req => r.fetch(req) };
    },
  },
};

const BASE = 'https://mt-czat.example.workers.dev';
const ROOM = 'a'.repeat(64);
const ROOM2 = 'b'.repeat(64);
const nick = { iv: 'AAAAAAAAAAAAAAAA', ct: 'bmljaw==' };
const A = 'userAAAA01', B = 'userBBBB02', C = 'userCCCC03';

async function call(path, body, method = 'POST') {
  const init = { method };
  if (body !== undefined) { init.body = typeof body === 'string' ? body : JSON.stringify(body); init.headers = { 'Content-Type': 'application/json' }; }
  const res = await worker.fetch(new Request(BASE + path, init), env);
  const text = await res.text();
  let data = text;
  try { data = JSON.parse(text); } catch {}
  return { status: res.status, data, headers: res.headers };
}
const poll = (room, uid, since = 0, typing = false) => call(`/r/${room}/poll`, { uid, nick, since, typing });
const send = (room, uid, to, ct = 'Y3Q=', iv = 'aXY=') => call(`/r/${room}/send`, { uid, nick, to, iv, ct });

// GET / i OPTIONS
{
  const r = await call('/', undefined, 'GET');
  assert.equal(r.status, 200); assert.equal(r.data, 'mt-czat ok');
  const o = await call(`/r/${ROOM}/poll`, undefined, 'OPTIONS');
  assert.equal(o.status, 204);
  assert.equal(o.headers.get('Access-Control-Allow-Origin'), '*');
  assert.equal(o.headers.get('Access-Control-Allow-Methods'), 'POST, OPTIONS');
  assert.equal(o.headers.get('Access-Control-Allow-Headers'), 'Content-Type');
}

// Błędy walidacji
assert.equal((await call('/r/XYZ/poll', { uid: A, nick, since: 0 })).status, 400);
assert.equal((await call(`/r/${ROOM}/nope`, {})).status, 404);
assert.equal((await call(`/r/${ROOM}/poll`, { uid: 'short', nick, since: 0 })).status, 400);
assert.equal((await call(`/r/${ROOM}/poll`, { uid: A, nick: { iv: 'x' }, since: 0 })).status, 400);
assert.equal((await call(`/r/${ROOM}/poll`, { uid: A, nick: { iv: 'A'.repeat(300), ct: 'A'.repeat(300) }, since: 0 })).status, 413);
assert.equal((await call(`/r/${ROOM}/poll`, 'not json')).status, 400);
assert.equal((await send(ROOM, A, null, 'A'.repeat(12001))).status, 413);
assert.equal((await send(ROOM, A, null, 'Y3Q=', 'A'.repeat(65))).status, 413);
assert.equal((await send(ROOM, A, 'bad!')).status, 400);
{
  const e = await call('/r/XYZ/send', {});
  assert.equal(typeof e.data.error, 'string');
  assert.equal(e.headers.get('Access-Control-Allow-Origin'), '*');
}

// Pusty pokój + obecność + pisanie
{
  const r = await poll(ROOM, A, 0, true);
  assert.equal(r.status, 200);
  assert.equal(r.data.now, clock);
  assert.deepEqual(r.data.msgs, []);
  assert.deepEqual(r.data.peers, [{ uid: A, nick, last: clock, typing: true }]);
  clock += 1000;
  const r2 = await poll(ROOM, B, 0, false);
  const pa = r2.data.peers.find(p => p.uid === A);
  assert.equal(pa.typing, true);
  clock += 9000; // > 8 s
  const r3 = await poll(ROOM, B, 0, false);
  assert.equal(r3.data.peers.find(p => p.uid === A).typing, false);
}

// Wysyłanie: publiczne, prywatne, ściśle rosnące ts
{
  const m1 = await send(ROOM, A, null);
  assert.equal(m1.status, 200); assert.equal(m1.data.ok, true);
  const m2 = await send(ROOM, A, B); // ten sam ms
  const m3 = await send(ROOM, B, C);
  assert.equal(m1.data.msg.ts, clock);
  assert.equal(m2.data.msg.ts, clock + 1);
  assert.equal(m3.data.msg.ts, clock + 2);
  assert.deepEqual(Object.keys(m1.data.msg).sort(), ['ct', 'id', 'iv', 'to', 'ts', 'uid']);
  assert.equal(m1.data.msg.to, null); assert.equal(m2.data.msg.to, B);
  assert.ok(m2.data.msg.id > m1.data.msg.id);

  const ids = r => r.data.msgs.map(m => m.id);
  const pa = await poll(ROOM, A); // publiczna + własna prywatna do B
  assert.deepEqual(ids(pa), [m1.data.msg.id, m2.data.msg.id]);
  const pb = await poll(ROOM, B); // publiczna + do B + własna do C
  assert.deepEqual(ids(pb), [m1.data.msg.id, m2.data.msg.id, m3.data.msg.id]);
  const pc = await poll(ROOM, C); // publiczna + do C
  assert.deepEqual(ids(pc), [m1.data.msg.id, m3.data.msg.id]);
  const since = await poll(ROOM, B, m1.data.msg.ts);
  assert.deepEqual(ids(since), [m2.data.msg.id, m3.data.msg.id]);
  assert.deepEqual(pb.data.msgs[1], m2.data.msg);
  // Inny pokój jest odizolowany
  assert.deepEqual((await poll(ROOM2, A)).data.msgs, []);
}

// Limit 30 wysłań / minutę
{
  const U = 'spammer001';
  for (let i = 0; i < 30; i++) assert.equal((await send(ROOM2, U, null)).status, 200);
  const r = await send(ROOM2, U, null);
  assert.equal(r.status, 429); assert.equal(typeof r.data.error, 'string');
  clock += 61000;
  assert.equal((await send(ROOM2, U, null)).status, 200);
}

// Retencja: maks. 1000, limit 200 w poll, kasowanie > 7 dni
{
  const R = 'c'.repeat(64);
  for (let i = 0; i < 1010; i++) {
    const uid = 'bulkuser' + String(i % 50).padStart(2, '0');
    assert.equal((await send(R, uid, null)).status, 200);
    if (i % 25 === 0) clock += 1;
  }
  const p = await poll(R, A);
  assert.equal(p.data.msgs.length, 200);
  const cnt = rooms.get(R).sql.exec('SELECT COUNT(*) AS n FROM msgs').one().n;
  assert.equal(cnt, 1000);
  for (let i = 1; i < p.data.msgs.length; i++) assert.ok(p.data.msgs[i].ts > p.data.msgs[i - 1].ts);

  clock += 8 * 24 * 3600 * 1000;
  await send(R, A, null);
  assert.equal(rooms.get(R).sql.exec('SELECT COUNT(*) AS n FROM msgs').one().n, 1);
  const p2 = await poll(R, B);
  assert.deepEqual(p2.data.peers.map(x => x.uid).sort(), [A, B].sort()); // starzy rozmówcy wygaśli
}

console.log('OK');
