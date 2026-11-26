import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";

const target = await fetch("http://127.0.0.1:9222/json/new?about:blank", {
  method: "PUT",
}).then((r) => r.json());
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.onopen = resolve;
  socket.onerror = reject;
});
const pending = new Map();
const checks = [],
  findings = [],
  exceptions = [];
let fatalError;
let sequence = 0;
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++sequence;
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error("Timed out: " + method));
    }, 20000);
    pending.set(id, {
      resolve: (r) => {
        clearTimeout(timer);
        resolve(r);
      },
      reject: (e) => {
        clearTimeout(timer);
        reject(e);
      },
    });
    socket.send(JSON.stringify({ id, method, params }));
  });
}
socket.onmessage = ({ data }) => {
  const event = JSON.parse(data);
  if (event.id) {
    const call = pending.get(event.id);
    pending.delete(event.id);
    event.error
      ? call?.reject(new Error(JSON.stringify(event.error)))
      : call?.resolve(event.result);
  }
  if (event.method === "Runtime.exceptionThrown")
    exceptions.push(event.params.exceptionDetails.text);
  if (event.method === "Fetch.requestPaused") {
    const { requestId, request } = event.params;
    void (async () => {
      if (request.method === "OPTIONS") {
        await send("Fetch.fulfillRequest", {
          requestId,
          responseCode: 204,
          responseHeaders: [
            { name: "Access-Control-Allow-Origin", value: "*" },
            { name: "Access-Control-Allow-Headers", value: "*" },
            {
              name: "Access-Control-Allow-Methods",
              value: "GET, POST, PATCH, DELETE, OPTIONS",
            },
          ],
        });
        return;
      }
      const path = new URL(request.url).pathname;
      const response = await fetch("http://127.0.0.1:18180" + path, {
        method: request.method,
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        ...(request.postData ? { body: request.postData } : {}),
      });
      assert.equal(response.headers.get("x-qa-database"), "isolated");
      await send("Fetch.fulfillRequest", {
        requestId,
        responseCode: response.status,
        responseHeaders: [
          { name: "Content-Type", value: "application/json" },
          { name: "Access-Control-Allow-Origin", value: "*" },
          { name: "Access-Control-Allow-Headers", value: "*" },
        ],
        body: Buffer.from(await response.text()).toString("base64"),
      });
    })().catch((error) => {
      exceptions.push(error.message);
      void send("Fetch.failRequest", { requestId, errorReason: "Failed" });
    });
  }
};
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function evaluate(expression) {
  const response = await send("Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (response.exceptionDetails)
    throw new Error(JSON.stringify(response.exceptionDetails));
  return response.result.value;
}
async function waitFor(expression) {
  const end = Date.now() + 20000;
  while (Date.now() < end) {
    if (await evaluate(expression)) return;
    await pause(100);
  }
  throw new Error("Timed out: " + expression);
}
async function visit(url) {
  await send("Page.navigate", { url });
  await waitFor(
    `document.readyState === 'complete' && !!document.querySelector('app-home-page, app-login-page, app-dashboard-page, app-project-details') && !document.querySelector('.loading-overlay')`,
  );
}
async function check(name, expression, severity = "medium") {
  const passed = !!(await evaluate(expression));
  (passed ? checks : findings).push(
    passed ? name : { name, severity, url: await evaluate("location.href") },
  );
}
try {
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Fetch.enable", { patterns: [{ urlPattern: "*api/*" }] });
  await send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: "reduce" }],
  });
  await send("Emulation.setDeviceMetricsOverride", {
    width: 1440,
    height: 1000,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await visit("http://127.0.0.1:4200/");
  await evaluate(
    `document.querySelector('.lang-switch button[lang="fr"]').click()`,
  );
  await pause(100);
  await check(
    "Homepage receives real API services",
    `document.querySelector('#services').textContent.includes('Développement Web Sur-mesure')`,
  );
  await evaluate(
    `(()=>{for(const [key,value] of Object.entries({name:'QA browser test',email:'browser@example.test',subject:'Browser integration',message:'This message is sent only to the isolated QA database.'})){const input=document.querySelector('#contact-'+key);input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));}document.querySelector('#contact-submit').click()})()`,
  );
  await waitFor(
    `document.querySelector('.form-status').classList.contains('is-success')`,
  );
  checks.push(
    "Angular contact form stores a message through the real Laravel API",
  );
  await check(
    "Success resets the contact form",
    `document.querySelector('#contact-name').value === ''`,
  );

  const adminLogin = await fetch("http://127.0.0.1:18180/api/login", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({ email: "admin@example.com", password: "password" }),
  });
  assert.equal(adminLogin.headers.get("x-qa-database"), "isolated");
  assert.equal(adminLogin.status, 200);
  const { token } = await adminLogin.json();
  const adminHeaders = {
    Accept: "application/json",
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
  const api = async (path, method = "GET", body) => {
    const response = await fetch("http://127.0.0.1:18180/api" + path, {
      method,
      headers: adminHeaders,
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    assert.equal(response.headers.get("x-qa-database"), "isolated");
    assert.ok(response.ok, `QA API ${path}: ${response.status}`);
    return response.json();
  };
  const scolaria = (await api("/projects")).find(
    (project) => project.slug === "scolaria",
  );
  let skill;
  try {
    await api("/projects/" + scolaria.id, "PATCH", { is_published: false });
    const profile = (await api("/profiles"))[0];
    skill = await api("/skills", "POST", {
      profile_id: profile.id,
      name: "QA API skill",
      level: 85,
      category: "Backend",
    });
    await visit("http://127.0.0.1:4200/");
    await check(
      "An unpublished API project disappears from the public portfolio",
      `![...document.querySelectorAll('.project-content h3')].some(title => title.textContent === 'Scolaria')`,
      "high",
    );
    await check(
      "A skill created through the API appears on the public page",
      `document.querySelector('#skills').textContent.includes('QA API skill')`,
      "high",
    );
  } finally {
    await api("/projects/" + scolaria.id, "PATCH", {
      is_published: scolaria.is_published,
    });
    if (skill) await api("/skills/" + skill.id, "DELETE");
    await api("/logout", "POST", {});
  }

  for (const [url, selector, label] of [
    ["/login", "app-login-page", "Login route opens the login screen"],
    [
      "/dashboard",
      "app-login-page",
      "Dashboard redirects anonymous visitors to login",
    ],
    [
      "/does-not-exist-qa",
      ".not-found",
      "Unknown URL displays a not-found screen",
    ],
  ]) {
    await visit("http://127.0.0.1:4200" + url);
    await check(
      label,
      `!!document.querySelector(${JSON.stringify(selector)})`,
      url === "/does-not-exist-qa" ? "medium" : "high",
    );
  }

  await visit("http://127.0.0.1:18181/Omar-Idriss-D-veloppeur-Full-Stac/");
  await pause(500);
  await check(
    "Brand images load when deployed under the configured GitHub Pages subdirectory",
    `[...document.querySelectorAll('app-brand img')].every(image => image.complete && image.naturalWidth > 0)`,
    "high",
  );
  await check(
    "CV download targets the deployed subdirectory",
    `new URL(document.querySelector('.cv-download').href).pathname.startsWith('/Omar-Idriss-D-veloppeur-Full-Stac/assets/')`,
    "high",
  );
  const shot = await send("Page.captureScreenshot", { format: "png" });
  await mkdir("reports/qa", { recursive: true });
  await writeFile(
    "reports/qa/subdirectory.png",
    Buffer.from(shot.data, "base64"),
  );
  assert.deepEqual(exceptions, []);
  checks.push("No unhandled JavaScript exceptions in the tested journeys");
} catch (error) {
  fatalError = error.message;
  throw error;
} finally {
  await mkdir("reports/qa", { recursive: true });
  await writeFile(
    "reports/qa/browser.json",
    JSON.stringify(
      {
        passed: checks.length,
        findings,
        checks,
        exceptions,
        fatalError,
        api: "Real HTTP requests forwarded only to the isolated QA backend on port 18180",
      },
      null,
      2,
    ),
  );
  console.log(
    JSON.stringify({ passed: checks.length, findings, exceptions }, null, 2),
  );
  await send("Page.close").catch(() => {});
  socket.close();
}
