const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, "public");
const DATA_DIR = path.join(__dirname, "data");
const ITEMS_FILE = process.env.DATA_FILE || path.join(DATA_DIR, "items.json");
const USERS_FILE = process.env.USERS_FILE || path.join(DATA_DIR, "users.json");

fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(ITEMS_FILE)) fs.writeFileSync(ITEMS_FILE, "[]", "utf8");
if (!fs.existsSync(USERS_FILE)) fs.writeFileSync(USERS_FILE, "[]", "utf8");

const sessions = new Map();

function readUsers() {
  return JSON.parse(fs.readFileSync(USERS_FILE, "utf8"));
}

function writeUsers(users) {
  const temporaryFile = `${USERS_FILE}.tmp`;
  fs.writeFileSync(temporaryFile, JSON.stringify(users, null, 2), "utf8");
  fs.renameSync(temporaryFile, USERS_FILE);
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${hash}`;
}

function verifyPassword(password, storedHash) {
  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const expected = Buffer.from(parts[2], "hex");
  const actual = crypto.scryptSync(password, parts[1], 64);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

const defaultUsers = [
  { id: "demo-student", name: "Demo Student", email: "student@campus.edu", passwordHash: hashPassword("Student123") },
  { id: "demo-admin", name: "Demo Admin", email: "admin@campus.edu", passwordHash: hashPassword("Admin123"), role: "admin" }
];

if (readUsers().length === 0) writeUsers(defaultUsers);

function parseCookies(req) {
  const cookies = {};
  for (const pair of (req.headers.cookie || "").split(";")) {
    const separator = pair.indexOf("=");
    if (separator === -1) continue;
    cookies[pair.slice(0, separator).trim()] = decodeURIComponent(pair.slice(separator + 1).trim());
  }
  return cookies;
}

function currentUser(req) {
  const token = parseCookies(req).campus_session;
  if (!token) return null;
  const userId = sessions.get(token);
  return readUsers().find(user => user.id === userId) || null;
}

function publicUser(user) {
  return user ? { id: user.id, name: user.name, email: user.email, role: user.role || "student" } : null;
}

function setSession(res, userId) {
  const token = crypto.randomBytes(32).toString("hex");
  sessions.set(token, userId);
  res.setHeader("Set-Cookie", `campus_session=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=86400`);
  return token;
}

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml"
};

function send(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(data));
}

function readItems() {
  return JSON.parse(fs.readFileSync(ITEMS_FILE, "utf8"));
}

function writeItems(items) {
  const temporaryFile = `${ITEMS_FILE}.tmp`;
  fs.writeFileSync(temporaryFile, JSON.stringify(items, null, 2), "utf8");
  fs.renameSync(temporaryFile, ITEMS_FILE);
}

function body(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", chunk => {
      raw += chunk;
      if (raw.length > 1_000_000) {
        reject(new Error("Request body is too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); } catch (_) { reject(new Error("Invalid JSON")); }
    });
  });
}

function safeText(value, max = 500) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function validateItem(input) {
  const required = ["title", "category", "location", "date", "description", "contact"];
  const missing = required.filter(field => !safeText(input[field]));
  if (missing.length) return `Missing required fields: ${missing.join(", ")}`;
  if (!["lost", "found"].includes(input.type)) return "Type must be lost or found";
  return null;
}

const server = http.createServer(async (req, res) => {
  let url;
  let pathname;
  try {
    url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
    pathname = decodeURIComponent(url.pathname);
  } catch (_) {
    return send(res, 400, { error: "Invalid URL" });
  }

  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");

  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS"
    });
    return res.end();
  }

  if (pathname === "/api/health" && req.method === "GET") {
    return send(res, 200, {
      status: "ok",
      service: "Campus Lost and Found Portal",
      timestamp: new Date().toISOString()
    });
  }

  if (pathname === "/api/auth/me" && req.method === "GET") {
    return send(res, 200, { user: publicUser(currentUser(req)) });
  }

  if (pathname === "/api/auth/register" && req.method === "POST") {
    try {
      const input = await body(req);
      const name = safeText(input.name, 100);
      const email = safeText(input.email, 150).toLowerCase();
      const password = typeof input.password === "string" ? input.password : "";
      if (!name || !email || !password) return send(res, 400, { error: "Name, email, and password are required" });
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return send(res, 400, { error: "Enter a valid email address" });
      if (password.length < 8) return send(res, 400, { error: "Password must be at least 8 characters" });
      const users = readUsers();
      if (users.some(user => user.email.toLowerCase() === email)) {
        return send(res, 409, { error: "An account already exists with this email" });
      }
      const user = {
        id: crypto.randomUUID(),
        name,
        email,
        passwordHash: hashPassword(password),
        role: "student"
      };
      users.push(user);
      writeUsers(users);
      setSession(res, user.id);
      return send(res, 201, { user: publicUser(user) });
    } catch (error) {
      return send(res, 400, { error: error.message });
    }
  }

  if (pathname === "/api/auth/login" && req.method === "POST") {
    try {
      const input = await body(req);
      const email = safeText(input.email, 150).toLowerCase();
      const password = typeof input.password === "string" ? input.password : "";
      const user = readUsers().find(entry => entry.email.toLowerCase() === email);
      if (!user || !verifyPassword(password, user.passwordHash)) {
        return send(res, 401, { error: "Invalid email or password" });
      }
      setSession(res, user.id);
      return send(res, 200, { user: publicUser(user) });
    } catch (error) {
      return send(res, 400, { error: error.message });
    }
  }

  if (pathname === "/api/auth/logout" && req.method === "POST") {
    const token = parseCookies(req).campus_session;
    if (token) sessions.delete(token);
    res.setHeader("Set-Cookie", "campus_session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0");
    return send(res, 200, { message: "Logged out" });
  }

  if (pathname === "/api/items" && req.method === "GET") {
    let items = readItems();
    const type = url.searchParams.get("type");
    const category = url.searchParams.get("category");
    const search = (url.searchParams.get("search") || "").toLowerCase();
    if (type) items = items.filter(item => item.type === type);
    if (category) items = items.filter(item => item.category === category);
    if (search) {
      items = items.filter(item =>
        [item.title, item.location, item.description, item.category]
          .some(value => value.toLowerCase().includes(search))
      );
    }
    return send(res, 200, items.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  }

  if (pathname === "/api/items" && req.method === "POST") {
    try {
      if (!currentUser(req)) return send(res, 401, { error: "Please log in to submit a report" });
      const input = await body(req);
      const error = validateItem(input);
      if (error) return send(res, 400, { error });
      const item = {
        id: crypto.randomUUID(),
        type: input.type,
        title: safeText(input.title, 100),
        category: safeText(input.category, 50),
        location: safeText(input.location, 100),
        date: safeText(input.date, 20),
        description: safeText(input.description),
        contact: safeText(input.contact, 100),
        status: "Open",
        imageUrl: safeText(input.imageUrl, 500),
        createdAt: new Date().toISOString()
      };
      const items = readItems();
      items.push(item);
      writeItems(items);
      return send(res, 201, item);
    } catch (error) {
      return send(res, 400, { error: error.message });
    }
  }

  const itemMatch = pathname.match(/^\/api\/items\/([^/]+)$/);
  if (itemMatch) {
    const id = itemMatch[1];
    if (req.method === "GET") {
      const item = readItems().find(entry => entry.id === id);
      return item ? send(res, 200, item) : send(res, 404, { error: "Item not found" });
    }
    if (req.method === "PUT") {
      try {
        const input = await body(req);
        const items = readItems();
        const index = items.findIndex(entry => entry.id === id);
        if (index === -1) return send(res, 404, { error: "Item not found" });
        const allowedStatuses = ["Open", "Claimed", "Resolved"];
        if (input.status && !allowedStatuses.includes(input.status)) {
          return send(res, 400, { error: "Invalid status" });
        }
        items[index] = { ...items[index], ...input, id: items[index].id };
        writeItems(items);
        return send(res, 200, items[index]);
      } catch (error) {
        return send(res, 400, { error: error.message });
      }
    }
    if (req.method === "DELETE") {
      const items = readItems();
      const filtered = items.filter(entry => entry.id !== id);
      if (filtered.length === items.length) return send(res, 404, { error: "Item not found" });
      writeItems(filtered);
      return send(res, 200, { message: "Item deleted successfully" });
    }
  }

  if (pathname === "/api/stats" && req.method === "GET") {
    const items = readItems();
    return send(res, 200, {
      total: items.length,
      lost: items.filter(item => item.type === "lost").length,
      found: items.filter(item => item.type === "found").length,
      resolved: items.filter(item => item.status === "Resolved").length
    });
  }

  let filePath;
  if (pathname === "/") filePath = path.join(PUBLIC_DIR, "index.html");
  else if (pathname === "/styles.css") filePath = path.join(PUBLIC_DIR, "styles.css");
  else if (pathname === "/app.js") filePath = path.join(PUBLIC_DIR, "app.js");
  else filePath = path.resolve(PUBLIC_DIR, `.${pathname}`);
  if (filePath !== PUBLIC_DIR && !filePath.startsWith(`${PUBLIC_DIR}${path.sep}`)) {
    return send(res, 403, { error: "Forbidden" });
  }
  fs.stat(filePath, (error, stats) => {
    if (error || !stats.isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end("Not found");
    }
    res.writeHead(200, { "Content-Type": mimeTypes[path.extname(filePath).toLowerCase()] || "application/octet-stream" });
    fs.createReadStream(filePath).pipe(res);
  });
});

if (require.main === module) {
  server.listen(PORT, () => console.log(`Campus Lost and Found Portal running at http://localhost:${PORT}`));
}

module.exports = { server };
