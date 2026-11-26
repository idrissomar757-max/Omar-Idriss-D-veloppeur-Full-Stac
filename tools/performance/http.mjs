import { writeFile, mkdir } from "node:fs/promises";
const label = process.argv[2] || "baseline";
const paths = [
  "/api/profiles",
  "/api/skills",
  "/api/experiences",
  "/api/projects",
  "/api/services",
  "/api/testimonials",
];
if (process.argv.includes("--slug"))
  paths.push("/api/projects/by-slug/clubify");
const results = [];
const quantile = (values, q) =>
  [...values].sort((a, b) => a - b)[Math.ceil(values.length * q) - 1];
for (const path of paths) {
  const times = [];
  let bytes;
  for (let i = 0; i < 21; i++) {
    const start = performance.now();
    const response = await fetch(`http://127.0.0.1:8100${path}`, {
      headers: { Accept: "application/json" },
    });
    const body = await response.arrayBuffer();
    if (!response.ok) throw new Error(`${path}: ${response.status}`);
    if (i) times.push(performance.now() - start);
    bytes = body.byteLength;
  }
  results.push({
    path,
    samples: times.length,
    p50Ms: quantile(times, 0.5),
    p95Ms: quantile(times, 0.95),
    bytes,
  });
}
await mkdir("reports/performance", { recursive: true });
await writeFile(
  `reports/performance/${label}-http.json`,
  JSON.stringify(
    {
      protocol:
        "Sequential loopback HTTP requests to PHP development server, includes application bootstrap; no load-test or production claim",
      results,
    },
    null,
    2,
  ),
);
console.log(JSON.stringify(results, null, 2));
