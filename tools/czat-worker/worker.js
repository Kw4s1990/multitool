// mt-czat — przekaźnik czatu E2E (Cloudflare Worker + Durable Object, SQLite).
// Serwer widzi wyłącznie szyfrogramy (iv/ct); klucze zostają u klientów.

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const ROOM_RE = /^[a-f0-9]{64}$/;
const UID_RE = /^[A-Za-z0-9_-]{8,40}$/;
const B64_RE = /^[A-Za-z0-9+/=_-]*$/;

const DAY = 24 * 60 * 60 * 1000;
const KEEP_MS = 7 * DAY;        // retencja wiadomości i obecności
const KEEP_MAX = 1000;          // maks. wiadomości w pokoju
const POLL_LIMIT = 200;         // maks. wiadomości w jednej odpowiedzi
const TYPING_MS = 8000;         // jak długo "pisze..." jest aktualne
const RATE_MAX = 30;            // maks. wysłań na uid na minutę
const BODY_MAX = 20000;         // maks. rozmiar ciała żądania (znaki)

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS },
  });
}
const err = (status, error) => json({ error }, status);

class HttpError extends Error {
  constructor(status, msg) { super(msg); this.status = status; }
}

function isB64(s, max) {
  return typeof s === 'string' && s.length <= max && B64_RE.test(s);
}

// ---------- Worker (router) ----------

async function fetch(request, env) {
  const url = new URL(request.url);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (request.method === 'GET' && url.pathname === '/') {
    return new Response('mt-czat ok', { status: 200, headers: { 'Content-Type': 'text/plain', ...CORS } });
  }

  const m = url.pathname.match(/^\/r\/([^/]+)\/(poll|send)$/);
  if (!m) return err(404, 'not found');
  if (request.method !== 'POST') return err(404, 'not found');
  const [, room, action] = m;
  if (!ROOM_RE.test(room)) return err(400, 'bad room');

  const stub = env.CHAT.get(env.CHAT.idFromName(room));
  const res = await stub.fetch(request);
  // Durable Object już dokłada CORS, ale na wszelki wypadek kopiujemy odpowiedź z nagłówkami.
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(CORS)) headers.set(k, v);
  return new Response(res.body, { status: res.status, headers });
}

export default { fetch };

// ---------- Durable Object (jeden na pokój) ----------

export class ChatRoom {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.sql = ctx.storage.sql;
    this.now = () => Date.now(); // podmienialne w testach
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS msgs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ts INTEGER NOT NULL,
        uid TEXT NOT NULL,
        dest TEXT,
        iv TEXT NOT NULL,
        ct TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS msgs_ts ON msgs(ts);
      CREATE TABLE IF NOT EXISTS peers (
        uid TEXT PRIMARY KEY,
        nick TEXT NOT NULL,
        last INTEGER NOT NULL,
        typing INTEGER NOT NULL DEFAULT 0,
        typingAt INTEGER NOT NULL DEFAULT 0
      );
    `);
  }

  async fetch(request) {
    try {
      const action = new URL(request.url).pathname.split('/').pop();
      const text = await request.text();
      if (text.length > BODY_MAX) throw new HttpError(413, 'body too large');
      let body;
      try { body = JSON.parse(text); } catch { throw new HttpError(400, 'bad json'); }
      if (!body || typeof body !== 'object') throw new HttpError(400, 'bad json');

      const uid = body.uid;
      if (typeof uid !== 'string' || !UID_RE.test(uid)) throw new HttpError(400, 'bad uid');
      const nick = body.nick;
      if (!nick || typeof nick !== 'object' || !isB64(nick.iv, 512) || !isB64(nick.ct, 512)) {
        throw new HttpError(400, 'bad nick');
      }
      if (nick.iv.length + nick.ct.length > 512) throw new HttpError(413, 'nick too large');
      const nickStr = JSON.stringify({ iv: nick.iv, ct: nick.ct });

      if (action === 'poll') return json(this.poll(uid, nickStr, body));
      if (action === 'send') return json(this.send(uid, nickStr, body));
      throw new HttpError(404, 'not found');
    } catch (e) {
      if (e instanceof HttpError) return err(e.status, e.message);
      return err(500, 'server error');
    }
  }

  poll(uid, nickStr, body) {
    const now = this.now();
    const since = Number.isFinite(body.since) ? body.since : 0;
    const typing = body.typing === true;

    this.sql.exec(
      `INSERT INTO peers (uid, nick, last, typing, typingAt) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(uid) DO UPDATE SET nick = excluded.nick, last = excluded.last,
         typing = excluded.typing, typingAt = excluded.typingAt`,
      uid, nickStr, now, typing ? 1 : 0, typing ? now : 0,
    );

    const msgs = this.sql.exec(
      `SELECT id, ts, uid, dest, iv, ct FROM msgs
       WHERE ts > ? AND (dest IS NULL OR dest = ? OR uid = ?)
       ORDER BY ts ASC LIMIT ?`,
      since, uid, uid, POLL_LIMIT,
    ).toArray().map(r => ({ id: r.id, ts: r.ts, uid: r.uid, to: r.dest ?? null, iv: r.iv, ct: r.ct }));

    const peers = this.sql.exec(
      `SELECT uid, nick, last, typing, typingAt FROM peers WHERE last >= ? ORDER BY last DESC`,
      now - KEEP_MS,
    ).toArray().map(r => ({
      uid: r.uid,
      nick: JSON.parse(r.nick),
      last: r.last,
      typing: !!r.typing && now - r.typingAt <= TYPING_MS,
    }));

    return { now, msgs, peers };
  }

  send(uid, nickStr, body) {
    const now = this.now();
    const to = body.to ?? null;
    if (to !== null && (typeof to !== 'string' || !UID_RE.test(to))) throw new HttpError(400, 'bad to');
    if (typeof body.iv !== 'string' || typeof body.ct !== 'string') throw new HttpError(400, 'bad payload');
    if (body.iv.length > 64 || body.ct.length > 12000) throw new HttpError(413, 'message too large');
    if (!isB64(body.iv, 64) || !isB64(body.ct, 12000) || !body.iv || !body.ct) {
      throw new HttpError(400, 'bad payload');
    }

    // Limit: maks. RATE_MAX wiadomości od uid w ostatniej minucie.
    const recent = this.sql.exec(
      `SELECT COUNT(*) AS n FROM msgs WHERE uid = ? AND ts > ?`, uid, now - 60000,
    ).one().n;
    if (recent >= RATE_MAX) throw new HttpError(429, 'too many messages, slow down');

    // Znacznik czasu ściśle rosnący w obrębie pokoju.
    const maxTs = this.sql.exec(`SELECT MAX(ts) AS m FROM msgs`).one().m ?? 0;
    const ts = Math.max(now, maxTs + 1);

    const id = this.sql.exec(
      `INSERT INTO msgs (ts, uid, dest, iv, ct) VALUES (?, ?, ?, ?, ?) RETURNING id`,
      ts, uid, to, body.iv, body.ct,
    ).one().id;

    // Obecność: aktualizujemy "last", wysłanie kończy "pisze...".
    this.sql.exec(
      `INSERT INTO peers (uid, nick, last, typing, typingAt) VALUES (?, ?, ?, 0, 0)
       ON CONFLICT(uid) DO UPDATE SET nick = excluded.nick, last = excluded.last, typing = 0`,
      uid, nickStr, now,
    );

    this.prune(now);
    return { ok: true, msg: { id, ts, uid, to, iv: body.iv, ct: body.ct } };
  }

  prune(now) {
    this.sql.exec(`DELETE FROM msgs WHERE ts < ?`, now - KEEP_MS);
    this.sql.exec(
      `DELETE FROM msgs WHERE id NOT IN (SELECT id FROM msgs ORDER BY ts DESC LIMIT ?)`, KEEP_MAX,
    );
    this.sql.exec(`DELETE FROM peers WHERE last < ?`, now - KEEP_MS);
  }
}
