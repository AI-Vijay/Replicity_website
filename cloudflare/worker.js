/* Replicity website server for Cloudflare Pages (free plan). Same API as api/index.php:
   careers applications, dashboard sign-in and publishing.
   DB (D1) holds applications, sign-in and published pages; FILES (KV) holds CVs and uploaded media.
   CVs are never public: they are only sent to a signed-in administrator. */
const CV_MAX = 5 * 1024 * 1024, MEDIA_MAX = 24 * 1024 * 1024;
const STATUSES = ["New", "Reviewed", "Shortlisted", "Rejected"];
const PAGES = { "index.html": "text/html", "careers.html": "text/html", "robots.txt": "text/plain", "sitemap.xml": "application/xml", "src/content.js": "text/javascript" };
const MEDIA = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", svg: "image/svg+xml", mp4: "video/mp4", webm: "video/webm", pdf: "application/pdf" };
const POSTS = ["apply", "setup", "login", "logout", "password", "application.status", "application.delete", "publish", "media"];
const SAFE = { "X-Content-Type-Options": "nosniff", "X-Frame-Options": "SAMEORIGIN", "Referrer-Policy": "strict-origin-when-cross-origin" };
const HOURS8 = 28800;

class Fail extends Error { constructor(m, http = 400, extra = {}) { super(m); this.http = http; this.extra = extra; } }
const out = (d, status = 200, headers = {}) => new Response(JSON.stringify(d), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...SAFE, ...headers } });
const now = () => Math.floor(Date.now() / 1000), iso = () => new Date().toISOString().slice(0, 19) + "Z";
const enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
const random = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha1 = async d => hex(await crypto.subtle.digest("SHA-1", typeof d === "string" ? enc.encode(d) : d));
const sha256 = async s => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
function same(a, b) { const x = enc.encode(String(a)), y = enc.encode(String(b)); return x.length === y.length && crypto.subtle.timingSafeEqual(x, y); }

/* ---------- database ---------- */
let ready;
function schema(env) {
  return ready ||= env.DB.batch([
    `CREATE TABLE IF NOT EXISTS applications(id INTEGER PRIMARY KEY AUTOINCREMENT, ref TEXT NOT NULL UNIQUE, name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL,
      position TEXT NOT NULL, message TEXT NOT NULL DEFAULT '', cv_file TEXT NOT NULL, cv_name TEXT NOT NULL, cv_type TEXT NOT NULL, cv_size INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'New', created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`,
    "CREATE TABLE IF NOT EXISTS throttle(k TEXT NOT NULL, at INTEGER NOT NULL)",
    "CREATE INDEX IF NOT EXISTS throttle_k ON throttle(k, at)",
    "CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY, v TEXT NOT NULL)",
    "CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY, csrf TEXT NOT NULL, seen INTEGER NOT NULL)",
    "CREATE TABLE IF NOT EXISTS pages(path TEXT PRIMARY KEY, body TEXT NOT NULL, rev TEXT NOT NULL, base TEXT NOT NULL)",
    "CREATE TABLE IF NOT EXISTS backups(id INTEGER PRIMARY KEY AUTOINCREMENT, content TEXT NOT NULL, at TEXT NOT NULL)"
  ].map(q => env.DB.prepare(q))).catch(e => { ready = null; throw e; });
}
const q = (env, sql, ...p) => env.DB.prepare(sql).bind(...p);

/* ---------- limits and sign-in ---------- */
const who = async (c, what) => what + ":" + await sha256((c.env.AUTH_KEY || "") + (c.req.headers.get("CF-Connecting-IP") || "-"));
async function limited(c, what, max, secs) {
  await q(c.env, "DELETE FROM throttle WHERE at < ?", now() - 86400).run();
  return await q(c.env, "SELECT COUNT(*) n FROM throttle WHERE k = ? AND at > ?", await who(c, what), now() - secs).first("n") >= max;
}
const hit = async (c, what) => q(c.env, "INSERT INTO throttle(k, at) VALUES(?, ?)", await who(c, what), now()).run();
/* The free plan allows little CPU time, so the hash is short but keyed with the AUTH_KEY secret, which is not in the
   database: a copy of the database alone cannot be used to guess the password. Sign-in attempts are limited too. */
async function hash(env, pw, salt) {
  const k = await crypto.subtle.importKey("raw", enc.encode(pw + "\0" + env.AUTH_KEY), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(salt), iterations: 10000 }, k, 256));
}
async function admin(env) { const v = await q(env, "SELECT v FROM settings WHERE k = 'admin'").first("v"); return v ? JSON.parse(v) : null; }
function username(v) { const u = str(v).trim().toLowerCase(); if (!/^[a-z0-9._@-]{3,60}$/.test(u)) throw new Fail("Use a username of 3 or more letters, numbers, dots or dashes."); return u; }
async function setPassword(env, user, pw) {
  if (pw.length < 10) throw new Fail("Use a password of at least 10 characters.");
  if (pw.length > 200) throw new Fail("This password is too long.");
  const salt = random(16), v = JSON.stringify({ user, salt, hash: await hash(env, pw, salt) });
  await env.DB.batch([q(env, "INSERT INTO settings(k, v) VALUES('admin', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v", v), env.DB.prepare("DELETE FROM sessions")]); // signs out every browser
}
async function check(env, user, pw) { const a = await admin(env); if (!a) return false; const ok = same(a.hash, await hash(env, pw, a.salt)); return same(a.user, str(user).trim().toLowerCase()) && ok; }
async function session(c) {
  const t = (/(?:^|;\s*)replicity_admin=([a-f0-9]{64})/.exec(c.req.headers.get("Cookie") || "") || [])[1]; if (!t) return null;
  const id = await sha256(t), s = await q(c.env, "SELECT * FROM sessions WHERE id = ? AND seen > ?", id, now() - HOURS8).first();
  if (s && now() - s.seen > 300) await q(c.env, "UPDATE sessions SET seen = ? WHERE id = ?", now(), id).run();
  return s;
}
const cookie = (c, v, age) => ({ "Set-Cookie": `replicity_admin=${v}; Path=/; HttpOnly; SameSite=Strict${age === undefined ? "" : "; Max-Age=" + age}${c.url.protocol === "https:" ? "; Secure" : ""}` });
async function signIn(c, extra = {}) {
  const t = random(32), csrf = random(24);
  await c.env.DB.batch([q(c.env, "DELETE FROM sessions WHERE seen < ?", now() - HOURS8), q(c.env, "INSERT INTO sessions(id, csrf, seen) VALUES(?, ?, ?)", await sha256(t), csrf, now())]);
  return out({ ok: true, csrf, rev: await revision(c), ...extra }, 200, cookie(c, t));
}
async function needAdmin(c, write) {
  const s = await session(c); if (!s) throw new Fail("Please sign in again.", 401);
  if (write && !same(s.csrf, c.req.headers.get("X-CSRF") || "")) throw new Fail("Your session has changed. Please reload the dashboard.", 403);
  return s;
}
function sameOrigin(c) { const o = c.req.headers.get("Origin"); if (o && o !== c.url.origin) throw new Fail("This form can only be sent from the website.", 403); }
const body = async c => { try { const j = await c.req.json(); return j && typeof j === "object" ? j : {}; } catch { return {}; } };
const str = v => typeof v === "string" ? v : "";
const text = (v, max, lines) => [...str(v).replace(/\r\n/g, "\n").replace(lines ? /[^\P{C}\n\t]/gu : /\p{C}+/gu, lines ? "" : " ").trim()].slice(0, max).join("");

/* ---------- careers applications ---------- */
/* The type is decided by the file's own content, not by its name or what the browser says. */
function cvType(buf) {
  const a = new Uint8Array(buf), at = (from, len) => new TextDecoder("latin1").decode(a.subarray(from, from + len));
  if (at(0, 1024).includes("%PDF-")) return ["pdf", "application/pdf"];
  if (hex(a.slice(0, 8)) === "d0cf11e0a1b11ae1") return ["doc", "application/msword"];
  if (at(0, 4) === "PK\x03\x04" && at(Math.max(0, a.length - 65536), 65536).includes("word/document.xml")) return ["docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
  return null;
}
async function apply(c) {
  sameOrigin(c);
  const big = () => new Fail("Your CV is larger than the 5 MB limit.", 413, { fields: { cv: "The limit is 5 MB." } });
  if (Number(c.req.headers.get("Content-Length") || 0) > CV_MAX + 200000) throw big();
  let f; try { f = await c.req.formData(); } catch { throw new Fail("The form did not arrive completely. Please try again."); }
  if (f.get("website")) return out({ ok: true }); // hidden field: only bots fill it
  if (await limited(c, "apply", 10, 3600)) throw new Fail("Too many applications from this connection. Please try again in an hour.", 429);
  const d = { name: text(f.get("name"), 100), email: text(f.get("email"), 160), phone: text(f.get("phone"), 24), position: text(f.get("position"), 160), message: text(f.get("message"), 3000, true) }, err = {};
  if (d.name.length < 2) err.name = "Please add your full name.";
  if (!/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>".]{2,}$/.test(d.email)) err.email = "Please add a valid email address.";
  if (!/^\+?[\d\s().-]+$/.test(d.phone) || !/^\d{7,15}$/.test(d.phone.replace(/\D/g, ""))) err.phone = "Please add a valid contact number.";
  if (!d.position) err.position = "Please choose a position.";
  const cv = f.get("cv"); let buf, type;
  if (!cv || typeof cv === "string" || !cv.size) err.cv = "Please attach your CV.";
  else if (cv.size > CV_MAX) err.cv = "This file is larger than the 5 MB limit.";
  else if (!(type = cvType(buf = await cv.arrayBuffer()))) err.cv = "This is not a valid PDF or Word file.";
  if (Object.keys(err).length) throw new Fail("Please check the highlighted fields.", 422, { fields: err });
  const base = text(cv.name, 160).split(/[\\/]/).pop().replace(/\.[^.]*$/, "").replace(/[^\p{L}\p{N} ._-]+/gu, "_").replace(/^[ .]+|[ .]+$/g, "") || "CV";
  const stored = "cv/" + random(20), ref = "RP-" + random(4).toUpperCase(), t = iso();
  await c.env.FILES.put(stored, buf);
  try {
    await q(c.env, "INSERT INTO applications(ref,name,email,phone,position,message,cv_file,cv_name,cv_type,cv_size,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
      ref, d.name, d.email, d.phone, d.position, d.message, stored, `${base}.${type[0]}`, type[1], buf.byteLength, t, t).run();
  } catch (e) { await c.env.FILES.delete(stored); throw e; }
  await hit(c, "apply");
  return out({ ok: true, ref });
}
/* dates in filters are calendar days in India */
function day(v, plus = 0) { if (!/^\d{4}-\d\d-\d\d$/.test(v || "")) return null; const t = Date.parse(v + "T00:00:00+05:30"); return isNaN(t) ? null : new Date(t + plus * 864e5).toISOString().slice(0, 19) + "Z"; }
async function applications(c) {
  const g = c.url.searchParams, w = [], p = [], add = (s, v) => { w.push(s); p.push(v); };
  if (g.get("position")) add("position = ?", g.get("position"));
  if (STATUSES.includes(g.get("status"))) add("status = ?", g.get("status"));
  if (day(g.get("from"))) add("created_at >= ?", day(g.get("from")));
  if (day(g.get("to"))) add("created_at < ?", day(g.get("to"), 1));
  const where = w.length ? " WHERE " + w.join(" AND ") : "", page = Math.max(1, parseInt(g.get("page")) || 1), size = 25;
  const [items, total, positions, counts] = await c.env.DB.batch([
    q(c.env, `SELECT id, ref, name, email, phone, position, message, cv_name, cv_size, status, created_at FROM applications${where} ORDER BY id DESC LIMIT ${size} OFFSET ${(page - 1) * size}`, ...p),
    q(c.env, `SELECT COUNT(*) n FROM applications${where}`, ...p),
    c.env.DB.prepare("SELECT DISTINCT position FROM applications ORDER BY position"), c.env.DB.prepare("SELECT status, COUNT(*) n FROM applications GROUP BY status")]);
  return out({ ok: true, items: items.results, total: total.results[0].n, page, size, statuses: STATUSES, positions: positions.results.map(x => x.position), counts: Object.fromEntries(counts.results.map(x => [x.status, x.n])) });
}
async function application(c, id) { const a = await q(c.env, "SELECT * FROM applications WHERE id = ?", Number(id) || 0).first(); if (!a) throw new Fail("This application no longer exists.", 404); return a; }
async function download(c) {
  const a = await application(c, c.url.searchParams.get("id")), f = await c.env.FILES.get(a.cv_file, "stream"); if (!f) throw new Fail("The CV file is missing on the server.", 404);
  return new Response(f, { headers: { ...SAFE, "Content-Type": a.cv_type, "Cache-Control": "private, no-store", "Content-Disposition": `attachment; filename="${a.cv_name.replace(/[^A-Za-z0-9 ._-]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(a.cv_name)}` } });
}

/* ---------- published pages: the dashboard's version, until a deployment brings a different src/content.js ---------- */
/* Cloudflare Pages keeps index.html at / and careers.html at /careers */
const CLEAN = { "index.html": "", "careers.html": "careers" };
const asset = (c, p, req) => c.env.ASSETS.fetch(new Request(new URL("/" + (CLEAN[p] ?? p), c.url.origin), req));
let deployed;
const base = c => deployed ||= asset(c, "src/content.js").then(r => r.text()).then(sha1).catch(e => { deployed = null; throw e; });
const published = async (c, p) => q(c.env, "SELECT body, rev FROM pages WHERE path = ? AND base = ?", p, await base(c)).first();
async function revision(c) { const p = await published(c, "src/content.js"); return p ? p.rev : base(c); }
async function publish(c) {
  const b = await body(c), files = b.files && typeof b.files === "object" ? b.files : {};
  for (const k in files) if (!Object.hasOwn(PAGES, k) || !str(files[k])) throw new Fail("Unexpected file: " + k);
  for (const k of ["index.html", "careers.html", "src/content.js", "robots.txt"]) if (!files[k]) throw new Fail("Missing file: " + k);
  for (const k in files) if (files[k].length > 1900000) throw new Fail(k + " is too large. Upload photos with the Choose… button.", 413);
  const live = await revision(c); if (!b.force && b.base !== live) throw new Fail("The live website was changed since this draft was started.", 409, { conflict: true });
  const rev = await sha1(files["src/content.js"]), from = await base(c), old = await published(c, "src/content.js");
  await c.env.DB.batch([ // one transaction: the website never shows a half-published state
    q(c.env, "INSERT INTO backups(content, at) VALUES(?, ?)", old ? old.body : await (await asset(c, "src/content.js")).text(), iso()),
    c.env.DB.prepare("DELETE FROM backups WHERE id NOT IN (SELECT id FROM backups ORDER BY id DESC LIMIT 20)"), c.env.DB.prepare("DELETE FROM pages"),
    ...Object.keys(files).map(k => q(c.env, "INSERT INTO pages(path, body, rev, base) VALUES(?, ?, ?, ?)", k, files[k], rev, from))]);
  return out({ ok: true, rev });
}
async function media(c) {
  if (Number(c.req.headers.get("Content-Length") || 0) > MEDIA_MAX + 100000) throw new Fail("Files can be up to 24 MB here. For a longer video, use a YouTube or other link.", 413);
  const f = (await c.req.formData().catch(() => new FormData())).get("file"); if (!f || typeof f === "string" || !f.size) throw new Fail("The file did not arrive.");
  const ext = (/\.([a-z0-9]+)$/i.exec(f.name) || [])[1]?.toLowerCase(); if (!Object.hasOwn(MEDIA, ext || "")) throw new Fail("This file type is not allowed.");
  const stem = f.name.replace(/\.[^.]*$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "file", buf = await f.arrayBuffer(), sum = await sha1(buf);
  for (let n = 1; ; n++) { // never replace a different photo
    const p = `files/media/${stem}${n > 1 ? "-" + n : ""}.${ext}`, r = await asset(c, p); if (r.ok) { if (await sha1(await r.arrayBuffer()) === sum) return out({ ok: true, path: p }); continue; }
    const k = await c.env.FILES.getWithMetadata(p, "stream"); if (k.value) { await k.value.cancel(); if (k.metadata?.sum === sum) return out({ ok: true, path: p }); continue; }
    await c.env.FILES.put(p, buf, { metadata: { sum } }); return out({ ok: true, path: p });
  }
}

async function api(c) {
  const a = c.url.searchParams.get("a") || ""; if (POSTS.includes(a) !== (c.req.method === "POST")) throw new Fail("Unknown request.", 404);
  if (!c.env.AUTH_KEY || !c.env.SETUP_CODE) throw new Fail("The secrets AUTH_KEY and SETUP_CODE are not set in Cloudflare.", 503);
  await schema(c.env);
  const slow = async () => { if (await limited(c, "login", 8, 900)) throw new Fail("Too many attempts. Please wait 15 minutes.", 429); };
  switch (a) {
    case "apply": return apply(c);
    case "status": { const setup = !await admin(c.env), s = setup ? null : await session(c); return out({ ok: true, app: "replicity", setup, hint: setup ? "Enter the setup code you received when the website was deployed to Cloudflare." : undefined, auth: !!s, csrf: s ? s.csrf : null, rev: s ? await revision(c) : null }); }
    case "setup": {
      sameOrigin(c); if (await admin(c.env)) throw new Fail("A password is already set. Please sign in.", 409); await slow(); const b = await body(c);
      if (!same(c.env.SETUP_CODE, str(b.code).trim().toUpperCase())) { await hit(c, "login"); throw new Fail("This setup code is not correct.", 403); }
      await setPassword(c.env, username(b.username), str(b.password)); return signIn(c);
    }
    case "login": {
      sameOrigin(c); await slow(); const b = await body(c);
      if (!await check(c.env, b.username, str(b.password))) { await hit(c, "login"); throw new Fail("The username or password is not correct.", 403); }
      await q(c.env, "DELETE FROM throttle WHERE k = ?", await who(c, "login")).run(); return signIn(c);
    }
    case "logout": { const s = await needAdmin(c, true); await q(c.env, "DELETE FROM sessions WHERE id = ?", s.id).run(); return out({ ok: true }, 200, cookie(c, "", 0)); }
    case "password": {
      await needAdmin(c, true); await slow(); const b = await body(c);
      const u = (await admin(c.env)).user; if (!await check(c.env, u, str(b.current))) { await hit(c, "login"); throw new Fail("The current password is not correct.", 403); }
      await setPassword(c.env, u, str(b.password)); return signIn(c);
    }
    case "applications": await needAdmin(c); return applications(c);
    case "application.status": {
      await needAdmin(c, true); const b = await body(c), x = await application(c, b.id); if (!STATUSES.includes(b.status)) throw new Fail("Unknown status.");
      await q(c.env, "UPDATE applications SET status = ?, updated_at = ? WHERE id = ?", b.status, iso(), x.id).run(); return out({ ok: true });
    }
    case "application.delete": { await needAdmin(c, true); const x = await application(c, (await body(c)).id); await q(c.env, "DELETE FROM applications WHERE id = ?", x.id).run(); await c.env.FILES.delete(x.cv_file); return out({ ok: true }); }
    case "cv": await needAdmin(c); return download(c);
    case "publish": await needAdmin(c, true); return publish(c);
    case "media": await needAdmin(c, true); return media(c);
  }
  throw new Fail("Unknown request.", 404);
}
/* photos and videos uploaded from the dashboard (the ones in the project are served as ordinary files) */
async function uploaded(c, p) {
  const ext = p.split(".").pop().toLowerCase(), f = Object.hasOwn(MEDIA, ext) ? await c.env.FILES.get(p, "arrayBuffer") : null; if (!f) return null;
  const head = { ...SAFE, "Content-Type": MEDIA[ext], "Cache-Control": "public, max-age=2592000", "Accept-Ranges": "bytes", ...(ext === "svg" ? { "Content-Security-Policy": "script-src 'none'" } : {}) }, n = f.byteLength;
  const r = /^bytes=(\d+)-(\d*)$/.exec(c.req.headers.get("Range") || ""); // Safari needs this to play video
  if (r && +r[1] < n) { const to = Math.min(r[2] ? +r[2] : n - 1, n - 1); return new Response(f.slice(+r[1], to + 1), { status: 206, headers: { ...head, "Content-Range": `bytes ${r[1]}-${to}/${n}` } }); }
  return new Response(f, { headers: head });
}

export default {
  async fetch(req, env) {
    const c = { req, env, url: new URL(req.url) }, path = c.url.pathname.slice(1), p = { "": "index.html", index: "index.html", careers: "careers.html" }[path] || path;
    try {
      if (p === "api/index.php") return await api(c);
      if (req.method !== "GET" && req.method !== "HEAD") return new Response("Not found", { status: 404, headers: SAFE });
      if (Object.hasOwn(PAGES, p)) {
        let page = null; try { await schema(env); page = await published(c, p); } catch (e) { console.error("published pages", e.message); } // the deployed page still works if the database does not
        if (page) {
          const tag = `"${page.rev}"`, head = { ...SAFE, "Content-Type": PAGES[p] + "; charset=utf-8", "Cache-Control": "no-cache", ETag: tag };
          return (req.headers.get("If-None-Match") || "").includes(tag) ? new Response(null, { status: 304, headers: head }) : new Response(page.body, { headers: head });
        }
        const r = await asset(c, p, req), head = new Headers(r.headers); for (const k in SAFE) head.set(k, SAFE[k]); return new Response(r.body, { status: r.status, headers: head });
      }
      if (p.startsWith("files/media/")) { const f = await uploaded(c, p); if (f) return f; }
      return await env.ASSETS.fetch(req);
    } catch (e) {
      if (e instanceof Fail) return out({ ok: false, error: e.message, ...e.extra }, e.http);
      console.error(e.stack || e); return out({ ok: false, error: "The server had a problem. Please try again." }, 500);
    }
  }
};
