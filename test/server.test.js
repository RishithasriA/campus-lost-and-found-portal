const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

test("REST API supports health, create, update, get, and delete", async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "lost-found-"));
  process.env.DATA_FILE = path.join(tempDir, "items.json");
  process.env.USERS_FILE = path.join(tempDir, "users.json");
  fs.writeFileSync(process.env.DATA_FILE, "[]");

  const { server } = require("../server");
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    const health = await fetch(`${baseUrl}/api/health`);
    assert.equal(health.status, 200);
    assert.equal((await health.json()).status, "ok");

    const anonymousCreate = await fetch(`${baseUrl}/api/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "lost", title: "Anonymous", category: "Other", location: "Library", date: "2026-12-10", description: "Test", contact: "test@example.com" })
    });
    assert.equal(anonymousCreate.status, 401);

    const registerResponse = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Test Student",
        email: "test.student@campus.edu",
        password: "Test1234"
      })
    });
    assert.equal(registerResponse.status, 201);
    assert.equal((await registerResponse.json()).user.email, "test.student@campus.edu");

    const loginResponse = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "student@campus.edu", password: "Student123" })
    });
    assert.equal(loginResponse.status, 200);
    const sessionCookie = loginResponse.headers.get("set-cookie").split(";")[0];

    const createdResponse = await fetch(`${baseUrl}/api/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: sessionCookie },
      body: JSON.stringify({
        type: "lost",
        title: "Test Calculator",
        category: "Electronics",
        location: "Lecture Hall",
        date: "2026-11-30",
        description: "Scientific calculator",
        contact: "student@saiuniversity.edu"
      })
    });
    assert.equal(createdResponse.status, 201);
    const created = await createdResponse.json();

    const updatedResponse = await fetch(`${baseUrl}/api/items/${created.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "Resolved" })
    });
    assert.equal(updatedResponse.status, 200);
    assert.equal((await updatedResponse.json()).status, "Resolved");

    const deletedResponse = await fetch(`${baseUrl}/api/items/${created.id}`, { method: "DELETE" });
    assert.equal(deletedResponse.status, 200);
  } finally {
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test("mobile styles keep the authentication button visible", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "public", "index.html"), "utf8");
  const css = fs.readFileSync(path.join(__dirname, "..", "public", "styles.css"), "utf8");
  assert.match(html, /id="authButton"[^>]*>Login</);
  assert.match(html, /id="registerButton"[^>]*>Register</);
  assert.match(css, /\.topbar nav \{ display:flex;/);
});

test("missing items return 404", async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "lost-found-missing-"));
  process.env.DATA_FILE = path.join(tempDir, "items.json");
  process.env.USERS_FILE = path.join(tempDir, "users.json");
  fs.writeFileSync(process.env.DATA_FILE, "[]");
  delete require.cache[require.resolve("../server")];
  const { server } = require("../server");
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));

  try {
    const address = server.address();
    const response = await fetch(`http://127.0.0.1:${address.port}/api/items/missing`);
    assert.equal(response.status, 404);
  } finally {
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
