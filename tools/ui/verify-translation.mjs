import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";

const output = "reports/ui/translation";
const base = "http://127.0.0.1:8101";
await mkdir(output, { recursive: true });
const target = await (
  await fetch(
    `http://127.0.0.1:${process.env.TRANSLATION_DEBUG_PORT || 9222}/json/new?about:blank`,
    { method: "PUT" },
  )
).json();
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.onopen = resolve;
  socket.onerror = reject;
});
let sequence = 0;
let offline = false;
const pending = new Map();
const errors = [];
const checks = [];
const fixtures = {
  profiles: [
    {
      id: 1,
      user_id: 1,
      bio: "Développeur Full-Stack Passionné",
      available_for_hire: true,
    },
  ],
  experiences: [
    {
      id: 1,
      type: "JOB",
      title: "Full-Stack Developer",
      company: "North American",
      start_date: "2024-01-01",
      description: "Genie Logiciel Et System D information",
    },
  ],
  services: [
    {
      id: 1,
      slug: "dev-web",
      title: "Développement Web Sur-mesure",
      description:
        "Création de sites vitrines et applications web performantes.",
      price_range: "1500€ - 5000€",
    },
  ],
};
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++sequence;
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`Browser command timed out: ${method}`));
    }, 20000);
    pending.set(id, {
      resolve: (result) => {
        clearTimeout(timer);
        resolve(result);
      },
      reject: (error) => {
        clearTimeout(timer);
        reject(error);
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
    errors.push(event.params.exceptionDetails.text);
  if (event.method === "Fetch.requestPaused") {
    const { requestId, request } = event.params;
    const resource = new URL(request.url).pathname.split("/").at(-1);
    const value = request.url.includes("/by-slug/")
      ? null
      : (fixtures[resource] ?? []);
    void send("Fetch.fulfillRequest", {
      requestId,
      responseCode: offline ? 503 : 200,
      responseHeaders: [
        { name: "Content-Type", value: "application/json" },
        { name: "Access-Control-Allow-Origin", value: "*" },
      ],
      body: Buffer.from(JSON.stringify(value)).toString("base64"),
    }).catch((error) => errors.push(error.message));
  }
};
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function evaluate(expression) {
  const result = await send("Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (result.exceptionDetails)
    throw new Error(JSON.stringify(result.exceptionDetails));
  return result.result.value;
}
async function waitFor(expression) {
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    if (await evaluate(expression)) return;
    await pause(100);
  }
  throw new Error(`Timed out: ${expression}`);
}
async function expect(name, expression) {
  assert.equal(await evaluate(expression), true, name);
  checks.push(name);
}
async function home() {
  await send("Page.navigate", { url: base + "/" });
  await waitFor(
    `document.querySelector('.lang-switch') && !document.querySelector('.loading-overlay')`,
  );
}
async function select(language) {
  await evaluate(
    `document.querySelector('.lang-switch button[lang="${language}"]').click()`,
  );
  await waitFor(`document.documentElement.lang === '${language}'`);
  await pause(200);
}
const expected = {
  fr: [
    "Bases de données",
    "Certifications.",
    "Arabe, Français, Anglais",
    "Développement Web Sur-mesure",
    "Développeur Full-Stack",
  ],
  en: [
    "Databases",
    "Certifications.",
    "Arabic, French, English",
    "Custom web development",
    "Full-Stack Developer",
  ],
  ar: [
    "قواعد البيانات",
    "الشهادات.",
    "العربية، الفرنسية، الإنجليزية",
    "تطوير ويب حسب الطلب",
    "مطور ويب متكامل",
  ],
  de: [
    "Datenbanken",
    "Zertifizierungen.",
    "Arabisch, Französisch, Englisch",
    "Individuelle Webentwicklung",
    "Full-Stack-Entwickler",
  ],
};

try {
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Fetch.enable", { patterns: [{ urlPattern: "*api/*" }] });
  await send("Emulation.setDeviceMetricsOverride", {
    width: 1440,
    height: 960,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: "reduce" }],
  });
  await home();
  await evaluate("localStorage.clear()");
  for (const language of ["en", "de", "ar", "fr"]) {
    await select(language);
    const [skills, certs, languages, service, role] = expected[language];
    for (const [selector, text] of [
      ["#skills", skills],
      ["#certifications-title", certs],
      ["#about", languages],
      ["#services", service],
      [".typing-role", role],
    ]) {
      await expect(
        `${language}: ${selector} follows the active language`,
        `document.querySelector(${JSON.stringify(selector)}).textContent.includes(${JSON.stringify(text)})`,
      );
    }
    await expect(
      `${language}: document direction`,
      `document.documentElement.dir === '${language === "ar" ? "rtl" : "ltr"}'`,
    );
    await expect(
      `${language}: accessible navigation`,
      `document.querySelector('.nav-links').getAttribute('aria-label') !== ''`,
    );
    await expect(
      `${language}: page title`,
      `document.title.includes(${JSON.stringify(role)})`,
    );
  }
  await select("en");
  await evaluate(`document.querySelector('.service-cta').click()`);
  await select("de");
  await expect(
    "An automatically selected service subject follows the language",
    `document.querySelector('#contact-subject').value === 'Individuelle Webentwicklung'`,
  );
  await evaluate(
    `const field = document.querySelector('#contact-subject'); field.value = 'My custom enquiry'; field.dispatchEvent(new Event('input', { bubbles: true }))`,
  );
  await select("ar");
  await expect(
    "Visitor-written enquiry is preserved",
    `document.querySelector('#contact-subject').value === 'My custom enquiry'`,
  );
  await send("Page.reload");
  await waitFor(
    `document.querySelector('.lang-switch') && !document.querySelector('.loading-overlay')`,
  );
  await expect(
    "Arabic preference survives reload",
    `document.documentElement.lang === 'ar' && document.documentElement.dir === 'rtl' && document.querySelector('#certifications-title').textContent === 'الشهادات.'`,
  );

  for (const width of [320, 390, 768, 1440]) {
    await send("Emulation.setDeviceMetricsOverride", {
      width,
      height: 960,
      deviceScaleFactor: 1,
      mobile: width < 768,
    });
    for (const language of ["fr", "en", "de", "ar"]) {
      await select(language);
      await expect(
        `${width}px ${language}: no horizontal overflow`,
        "document.documentElement.scrollWidth <= innerWidth",
      );
    }
  }

  await select("en");
  await send("Page.navigate", { url: base + "/projects/drivana" });
  await waitFor(`document.querySelector('.features-list')`);
  await expect(
    "Case study keeps the selected language",
    `document.querySelector('.description').textContent.includes('Car rental web application') && document.querySelector('.features-list').textContent.includes('Vehicle catalogue') && document.querySelector('.impact-card').textContent.includes('Fully automated booking process')`,
  );
  await evaluate(`document.querySelector('.back-link').click()`);
  await waitFor(
    `document.querySelector('.lang-switch') && !document.querySelector('.loading-overlay')`,
  );
  await expect(
    "Return from case study keeps the language",
    `document.documentElement.lang === 'en' && document.querySelector('#about').textContent.includes('Arabic, French, English')`,
  );

  offline = true;
  await home();
  await expect(
    "Offline services are translated",
    `document.querySelector('#services').textContent.includes('Premium showcase website') && document.querySelector('#services').textContent.includes('From EUR 800')`,
  );
  await expect(
    "Offline project descriptions are translated",
    `document.querySelector('#projects').textContent.includes('Car rental web application')`,
  );
  await expect(
    "Offline certifications use the active locale",
    `document.querySelector('.testimonial-grid').textContent.includes('Jun 2026')`,
  );

  offline = false;
  await send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: "no-preference" }],
  });
  await home();
  await waitFor(`document.querySelector('#projects-title .kinetic-source')`);
  await select("de");
  await waitFor(
    `document.querySelector('#projects-title .kinetic-visual')?.textContent === 'Projekte'`,
  );
  await expect(
    "Animated heading updates after switching language",
    `document.querySelector('#projects-title .kinetic-source').textContent === 'Projekte'`,
  );
  await select("ar");
  await waitFor(
    `document.querySelector('#projects-title .kinetic-visual')?.textContent === 'المشاريع'`,
  );
  await expect(
    "Animated headings preserve Arabic text",
    `document.querySelector('#projects-title .kinetic-source').textContent === 'المشاريع'`,
  );
  assert.deepEqual(errors, [], "No browser runtime errors");
  checks.push("No browser runtime errors");
  console.log(`${checks.length} translation checks passed.`);
} finally {
  await writeFile(
    `${output}/verification.json`,
    JSON.stringify({ checks, errors }, null, 2),
  );
  await send("Page.close").catch(() => {});
  socket.close();
}
