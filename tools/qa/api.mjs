import assert from "node:assert/strict";
import { mkdir, readFile, writeFile, access } from "node:fs/promises";
import { resolve } from "node:path";

const origin = "http://127.0.0.1:18180/api";
const health = await fetch("http://127.0.0.1:18180/__qa/health").then(
  (response) => response.json(),
);
assert.equal(
  health.isolated,
  true,
  "Only run write tests against the isolated QA database",
);
const checks = [];
const failures = [];
async function check(name, work) {
  try {
    await work();
    checks.push(name);
  } catch (error) {
    failures.push({ name, error: error.message });
  }
}
async function request(path, method = "GET", body, token) {
  const response = await fetch(origin + path, {
    method,
    headers: {
      Accept: "application/json",
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(10000),
  });
  assert.equal(response.headers.get("x-qa-database"), "isolated");
  return {
    status: response.status,
    body: await response.json(),
    headers: response.headers,
  };
}
const publicPaths = [
  "/projects",
  "/services",
  "/profiles",
  "/skills",
  "/experiences",
  "/testimonials",
];
for (const path of publicPaths) {
  await check(`Public GET ${path} returns a JSON array`, async () => {
    const response = await request(path);
    assert.equal(response.status, 200);
    assert.ok(Array.isArray(response.body));
  });
}
await check("Project slug lookup returns the selected project", async () => {
  const response = await request("/projects/by-slug/drivana");
  assert.equal(response.status, 200);
  assert.equal(response.body.slug, "drivana");
});
await check("Unknown project returns 404", async () => {
  assert.equal(
    (await request("/projects/by-slug/qa-does-not-exist")).status,
    404,
  );
});
for (const path of [
  "/messages",
  "/requests",
  "/transactions",
  "/notifications",
  "/calendar-events",
  "/chat-sessions",
  "/user",
]) {
  await check(`Anonymous access to ${path} is rejected`, async () => {
    assert.equal((await request(path)).status, 401);
  });
}
await check("Invalid contact returns field validation errors", async () => {
  const response = await request("/messages", "POST", {
    email: "invalid",
    message: "short",
  });
  assert.equal(response.status, 422);
  assert.ok(
    response.body.errors.name &&
      response.body.errors.email &&
      response.body.errors.message,
  );
});
let contactId;
await check("Valid contact is stored by the real API", async () => {
  const response = await request("/messages", "POST", {
    name: "QA isolated test",
    email: "qa@example.test",
    subject: "Local integration test",
    message: "A contact message saved only in the isolated QA database.",
    source: "CONTACT",
  });
  assert.equal(response.status, 201);
  contactId = response.body.id;
  assert.equal(response.body.is_read, false);
});
let adminToken;
await check("Admin can log in", async () => {
  const response = await request("/login", "POST", {
    email: "admin@example.com",
    password: "password",
  });
  assert.equal(response.status, 200);
  assert.equal(response.body.user.role, "ADMIN");
  assert.ok(
    !("password" in response.body.user) &&
      !("two_factor_secret" in response.body.user),
  );
  adminToken = response.body.token;
});
await check("Admin can read a stored contact", async () => {
  assert.ok(adminToken && contactId);
  const response = await request(
    `/messages/${contactId}`,
    "GET",
    undefined,
    adminToken,
  );
  assert.equal(response.status, 200);
  assert.equal(response.body.name, "QA isolated test");
});
await check("Admin can mark a contact as read", async () => {
  assert.equal(
    (
      await request(
        `/messages/${contactId}`,
        "PATCH",
        { is_read: true },
        adminToken,
      )
    ).body.is_read,
    true,
  );
});
let userToken;
await check("Client can log in", async () => {
  const response = await request("/login", "POST", {
    email: "john.doe@example.com",
    password: "password",
  });
  assert.equal(response.status, 200);
  assert.equal(response.body.user.role, "USER");
  userToken = response.body.token;
});
await check("Client cannot read private contact messages", async () => {
  assert.equal(
    (await request("/messages", "GET", undefined, userToken)).status,
    403,
  );
});
let createdRequest;
await check("Client creates a request owned by their account", async () => {
  const response = await request(
    "/requests",
    "POST",
    {
      title: "QA isolated request",
      description: "Request created in the disposable QA database.",
    },
    userToken,
  );
  assert.equal(response.status, 201);
  assert.equal(response.body.status, "PENDING");
  createdRequest = response.body.id;
});
await check("Client sees their own requests", async () => {
  const response = await request("/requests", "GET", undefined, userToken);
  assert.equal(response.status, 200);
  assert.ok(response.body.some((item) => item.id === createdRequest));
});
await check("Client cannot create portfolio projects", async () => {
  assert.equal(
    (await request("/projects", "POST", { title: "Unauthorized" }, userToken))
      .status,
    403,
  );
});
await check("Cross-origin requests from Angular are supported", async () => {
  const response = await fetch(origin + "/projects", {
    method: "OPTIONS",
    headers: {
      Origin: "http://127.0.0.1:4200",
      "Access-Control-Request-Method": "GET",
      "Access-Control-Request-Headers": "authorization",
    },
  });
  assert.ok([200, 204].includes(response.status));
  assert.ok(response.headers.get("access-control-allow-origin"));
});
await check("Logout revokes the client token", async () => {
  assert.equal((await request("/logout", "POST", {}, userToken)).status, 200);
  assert.equal(
    (await request("/user", "GET", undefined, userToken)).status,
    401,
  );
});
await check("Logout revokes the admin token", async () => {
  assert.equal((await request("/logout", "POST", {}, adminToken)).status, 200);
  assert.equal(
    (await request("/user", "GET", undefined, adminToken)).status,
    401,
  );
});

const source = await readFile(
  "frontend/src/app/core/portfolio/portfolio.mock.ts",
  "utf8",
);
const assets = [
  ...new Set(
    [...source.matchAll(/["'](\/assets\/[^"']+)["']/g)].map(
      (match) => match[1],
    ),
  ),
];
for (const asset of assets) {
  await check(`Project asset exists: ${asset}`, () =>
    access(resolve("frontend/public", "." + asset)),
  );
}
await mkdir("reports/qa", { recursive: true });
await writeFile(
  "reports/qa/api.json",
  JSON.stringify(
    {
      passed: checks.length,
      failed: failures.length,
      checks,
      failures,
      database: "Isolated SQLite QA database; no application data modified.",
    },
    null,
    2,
  ),
);
console.log(
  JSON.stringify(
    { passed: checks.length, failed: failures.length, failures },
    null,
    2,
  ),
);
if (failures.length) process.exitCode = 1;
