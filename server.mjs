import http from "node:http";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, existsSync, mkdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
const root = path.dirname(fileURLToPath(import.meta.url)),
  port = Number(process.env.PORT || 5056),
  origin = "http://127.0.0.1:" + port;
mkdirSync(path.join(root, "data"), { recursive: true });
const db = new DatabaseSync(
  process.env.PLACEMENT_DB || path.join(root, "data", "placement.sqlite"),
);
db.exec(`PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,email TEXT UNIQUE NOT NULL,name TEXT NOT NULL,role TEXT CHECK(role IN ('student','officer')),salt TEXT NOT NULL,hash TEXT NOT NULL,department TEXT DEFAULT '',skills TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS jobs(id INTEGER PRIMARY KEY,company TEXT NOT NULL,title TEXT NOT NULL,location TEXT NOT NULL,package TEXT NOT NULL,deadline TEXT NOT NULL,description TEXT NOT NULL,open INTEGER NOT NULL DEFAULT 1,created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS applications(id INTEGER PRIMARY KEY,user_id INTEGER REFERENCES users(id),job_id INTEGER REFERENCES jobs(id),status TEXT NOT NULL DEFAULT 'Applied',created TEXT DEFAULT CURRENT_TIMESTAMP,UNIQUE(user_id,job_id));
`);
const hash = (password, salt) => scryptSync(password, salt, 64).toString("hex");
function seed(email, name, role, password) {
  if (!db.prepare("SELECT id FROM users WHERE email=?").get(email)) {
    const salt = randomBytes(16).toString("hex");
    db.prepare(
      "INSERT INTO users(email,name,role,salt,hash) VALUES(?,?,?,?,?)",
    ).run(email, name, role, salt, hash(password, salt));
  }
}
seed("student@portal.example", "Student workspace", "student", "StudentDemo!");
seed(
  "officer@portal.example",
  "Placement Coordinator",
  "officer",
  "OfficerDemo!",
);
const sessions = new Map(),
  attempts = new Map(),
  STATES = [
    "Applied",
    "Under review",
    "Interview scheduled",
    "Offer received",
    "Closed",
  ];
const analytics = JSON.parse(
  readFileSync(path.join(root, "data", "analytics.json"), "utf8"),
);
const safeUser = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  role: u.role,
  department: u.department,
  skills: u.skills,
});
function send(res, status, obj) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(obj));
}

function token(req) {
  return (req.headers.cookie || "")
    .split(";")
    .map((s) => s.trim())
    .find((s) => s.startsWith("placement_session="))
    ?.slice(18);
}
function user(req) {
  const key = token(req),
    entry = sessions.get(key);
  if (!entry || entry.exp < Date.now()) {
    if (key) sessions.delete(key);
    return null;
  }
  return db.prepare("SELECT * FROM users WHERE id=?").get(entry.id);
}
async function body(req) {
  let arr = [],
    len = 0;
  for await (const c of req) {
    len += c.length;
    if (len > 65536) throw Error("Request too large");
    arr.push(c);
  }
  return JSON.parse(Buffer.concat(arr).toString() || "{}");
}
function text(v, max, required = true) {
  if (typeof v !== "string" || v.trim().length > max || (required && !v.trim()))
    throw Error("Please complete the required fields.");
  return v.trim();
}
const today = () => new Date().toISOString().slice(0, 10);
function fail(res, status, message) {
  send(res, status, { error: message });
}
async function api(req, res, url) {
  const method = req.method,
    p = url.pathname;
  if (method !== "GET" && req.headers.origin !== origin)
    return fail(res, 403, "Invalid request origin");
  if (p === "/api/signup" && method === "POST") {
    const now = Date.now(),
      ip = "signup:" + req.socket.remoteAddress;
    let a = attempts.get(ip) || { count: 0, until: now + 60000 };
    if (now > a.until) a = { count: 0, until: now + 60000 };
    if (a.count >= 8)
      return fail(
        res,
        429,
        "Too many sign-up requests. Try again in a minute.",
      );
    a.count++;
    attempts.set(ip, a);
    const b = await body(req);
    const name = text(b.name, 100);
    const email = text(b.email, 180).toLowerCase();
    const department = text(b.department ?? "", 100, false);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return fail(res, 400, "Enter a valid email address.");
    if (
      typeof b.password !== "string" ||
      b.password.length < 8 ||
      b.password.length > 128
    )
      return fail(res, 400, "Password must contain 8 to 128 characters.");
    if (b.password !== b.confirmPassword)
      return fail(res, 400, "Passwords do not match.");
    if (db.prepare("SELECT id FROM users WHERE email=?").get(email))
      return fail(
        res,
        409,
        "This email is already registered. Sign in instead.",
      );
    const salt = randomBytes(16).toString("hex");
    db.prepare(
      "INSERT INTO users(email,name,role,salt,hash,department) VALUES(?,?,?,?,?,?)",
    ).run(email, name, "student", salt, hash(b.password, salt), department);
    return send(res, 201, { ok: true });
  }
  if (p === "/api/login" && method === "POST") {
    const now = Date.now(),
      ip = req.socket.remoteAddress;
    let a = attempts.get(ip) || { count: 0, until: now + 60000 };
    if (now > a.until) a = { count: 0, until: now + 60000 };
    if (a.count >= 8)
      return fail(res, 429, "Too many attempts. Try again in a minute.");
    const b = await body(req),
      email = text(b.email, 180).toLowerCase(),
      pass =
        typeof b.password === "string" && b.password.length <= 128
          ? b.password
          : "";
    const u = db.prepare("SELECT * FROM users WHERE email=?").get(email);
    if (
      !u ||
      !timingSafeEqual(
        Buffer.from(u.hash, "hex"),
        Buffer.from(hash(pass, u.salt), "hex"),
      )
    ) {
      a.count++;
      attempts.set(ip, a);
      return fail(res, 401, "Incorrect email or password");
    }
    attempts.delete(ip);
    const key = randomBytes(32).toString("hex");
    sessions.set(key, { id: u.id, exp: now + 8 * 3600000 });
    res.setHeader(
      "Set-Cookie",
      "placement_session=" +
        key +
        "; Path=/; HttpOnly; SameSite=Strict; Max-Age=28800",
    );
    return send(res, 200, { user: safeUser(u) });
  }
  if (p === "/api/logout" && method === "POST") {
    sessions.delete(token(req));
    res.setHeader(
      "Set-Cookie",
      "placement_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0",
    );
    return send(res, 200, { ok: true });
  }
  if (p === "/api/health")
    return send(res, 200, { service: "placement-portal", status: "ready" });
  const u = user(req);
  if (!u) return fail(res, 401, "Sign in to continue.");
  if (p === "/api/state" && method === "GET") {
    const jobs = db.prepare("SELECT * FROM jobs ORDER BY id DESC").all(),
      select =
        "a.id,a.job_id,a.status,a.created,j.company,j.title,u.name AS student,u.email AS student_email";
    const apps =
      u.role === "officer"
        ? db
            .prepare(
              "SELECT " +
                select +
                " FROM applications a JOIN jobs j ON a.job_id=j.id JOIN users u ON a.user_id=u.id ORDER BY a.id DESC",
            )
            .all()
        : db
            .prepare(
              "SELECT " +
                select +
                " FROM applications a JOIN jobs j ON a.job_id=j.id JOIN users u ON a.user_id=u.id WHERE a.user_id=? ORDER BY a.id DESC",
            )
            .all(u.id);
    return send(res, 200, {
      user: safeUser(u),
      jobs:
        u.role === "officer"
          ? jobs
          : jobs.filter((j) => j.open && j.deadline >= today()),
      applications: apps,
      analytics,
      canManageOfficers:
        u.role === "officer" && u.email === "officer@portal.example",
      officers:
        u.role === "officer" && u.email === "officer@portal.example"
          ? db
              .prepare(
                "SELECT id,name,email,department FROM users WHERE role='officer' ORDER BY id",
              )
              .all()
          : [],
    });
  }
  if (p === "/api/profile" && method === "PUT") {
    let b = await body(req);
    db.prepare("UPDATE users SET name=?,department=?,skills=? WHERE id=?").run(
      text(b.name, 100),
      text(b.department, 100, false),
      text(b.skills, 300, false),
      u.id,
    );
    return send(res, 200, { ok: true });
  }
  if (p === "/api/applications" && method === "POST") {
    if (u.role !== "student")
      return fail(res, 403, "Only a student can apply.");
    const b = await body(req),
      job = db.prepare("SELECT * FROM jobs WHERE id=?").get(Number(b.jobId));
    if (!job || !job.open || job.deadline < today())
      return fail(res, 409, "This opportunity is closed.");
    if (
      db
        .prepare("SELECT id FROM applications WHERE user_id=? AND job_id=?")
        .get(u.id, job.id)
    )
      return fail(res, 409, "Already applied.");
    db.prepare("INSERT INTO applications(user_id,job_id) VALUES(?,?)").run(
      u.id,
      job.id,
    );
    return send(res, 201, { ok: true });
  }
  if (u.role !== "officer")
    return fail(res, 403, "Placement Coordinator access required.");
  if (p === "/api/officers" && method === "POST") {
    if (u.email !== "officer@portal.example")
      return fail(
        res,
        403,
        "Only the primary placement coordinator can add coordinators.",
      );
    const b = await body(req);
    const name = text(b.name, 100);
    const email = text(b.email, 180).toLowerCase();
    const department = text(b.department ?? "", 100, false);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return fail(res, 400, "Enter a valid email address.");
    if (
      typeof b.password !== "string" ||
      b.password.length < 8 ||
      b.password.length > 128
    )
      return fail(res, 400, "Password must contain 8 to 128 characters.");
    if (b.password !== b.confirmPassword)
      return fail(res, 400, "Passwords do not match.");
    if (db.prepare("SELECT id FROM users WHERE email=?").get(email))
      return fail(res, 409, "This email is already registered.");
    const salt = randomBytes(16).toString("hex");
    db.prepare(
      "INSERT INTO users(email,name,role,salt,hash,department) VALUES(?,?,?,?,?,?)",
    ).run(email, name, "officer", salt, hash(b.password, salt), department);
    return send(res, 201, { ok: true });
  }
  if (p === "/api/jobs" && method === "POST") {
    const b = await body(req),
      date = text(b.deadline, 10);
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      date < today() ||
      Number.isNaN(Date.parse(date))
    )
      throw Error("Enter a valid future deadline.");
    db.prepare(
      "INSERT INTO jobs(company,title,location,package,deadline,description) VALUES(?,?,?,?,?,?)",
    ).run(
      text(b.company, 100),
      text(b.title, 100),
      text(b.location, 100),
      text(b.package, 80, false),
      date,
      text(b.description, 2000),
    );
    return send(res, 201, { ok: true });
  }
  if (/^\/api\/jobs\/\d+$/.test(p) && method === "PATCH") {
    let b = await body(req),
      id = Number(p.split("/").pop());
    if (typeof b.open !== "boolean") throw Error("Invalid status");
    const r = db
      .prepare("UPDATE jobs SET open=? WHERE id=?")
      .run(b.open ? 1 : 0, id);
    return r.changes
      ? send(res, 200, { ok: true })
      : fail(res, 404, "Job not found");
  }
  if (/^\/api\/applications\/\d+$/.test(p) && method === "PATCH") {
    const b = await body(req),
      id = Number(p.split("/").pop());
    if (!STATES.includes(b.status)) throw Error("Invalid status");
    const r = db
      .prepare("UPDATE applications SET status=? WHERE id=?")
      .run(b.status, id);
    return r.changes
      ? send(res, 200, { ok: true })
      : fail(res, 404, "Application not found");
  }
  return fail(res, 404, "Endpoint not found");
}
const dist = path.join(root, "dist"),
  types = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
  };
const server = http.createServer(async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  );
  try {
    const url = new URL(req.url, origin);
    if (url.pathname.startsWith("/api/")) return await api(req, res, url);
    if (req.method !== "GET") return fail(res, 405, "Method not allowed");
    let f = path.resolve(dist, "." + decodeURIComponent(url.pathname));
    if (!f.startsWith(dist + path.sep) && f !== dist)
      return fail(res, 404, "Not found");
    if (f === dist) f = path.join(dist, "index.html");
    if (!existsSync(f) || !statSync(f).isFile())
      return fail(res, 404, "Not found");
    res.writeHead(200, {
      "Content-Type": types[path.extname(f)] || "application/octet-stream",
      "Cache-Control": "no-store",
    });
    res.end(readFileSync(f));
  } catch (e) {
    if (!res.headersSent)
      fail(
        res,
        400,
        e instanceof SyntaxError ? "Invalid request data" : e.message,
      );
    else res.end();
  }
});
server.listen(port, "127.0.0.1", () =>
  console.log("Placement Portal ready: " + origin),
);
