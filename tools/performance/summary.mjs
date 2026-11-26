import { readFile } from "node:fs/promises";
for (const label of process.argv.slice(2)) {
  const data = JSON.parse(
    await readFile(`reports/performance/${label}-browser.json`),
  );
  for (const path of [...new Set(data.runs.map((r) => r.path))]) {
    const runs = data.runs.filter((r) => r.path === path);
    const median = (values) =>
      [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
    console.log(
      JSON.stringify({
        label,
        path,
        lcpMs: median(runs.map((r) => r.timing.lcpMs)),
        cls: median(runs.map((r) => r.timing.cls)),
        bytes: median(
          runs.map((r) => r.requests.reduce((n, x) => n + (x.bytes || 0), 0)),
        ),
        apiRequests: runs[0].requests.filter((x) => x.url.includes("/api/"))
          .length,
        longTasks: median(runs.map((r) => r.timing.longTasks.length)),
        rafCallbacks: median(runs.map((r) => r.timing.rafCallbacks || 0)),
        lcpElement: runs[0].timing.lcpElement,
        elapsed: runs.map((r) => r.elapsedMs),
        imagesRequested: runs.map(
          (r) => r.requests.filter((x) => x.type === "Image").length,
        ),
      }),
    );
  }
}
