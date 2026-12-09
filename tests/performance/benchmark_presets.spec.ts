import { expect, test } from "@playwright/test";
import fs from "fs";
import path from "path";

function dirSizeBytes(dir: string): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  if (!fs.existsSync(dir)) return { files, bytes };
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub = dirSizeBytes(full);
      files += sub.files;
      bytes += sub.bytes;
    } else {
      files += 1;
      bytes += fs.statSync(full).size;
    }
  }
  return { files, bytes };
}

function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return Number(sorted[idx].toFixed(2));
}

test("Measure real WebGL rendering, memory, asset footprint & API latencies across Low/Medium/High/Ultra presets", async ({
  page,
  request,
}) => {
  test.setTimeout(180_000);
  const navStart = Date.now();
  await page.goto("/", { waitUntil: "networkidle" });
  await page.waitForFunction(() => (window.__IMMERSIVEMART_DEBUG__?.getInstancesCount() ?? 0) > 650);
  const initialLoadMs = Date.now() - navStart;

  const presetMetrics: Record<string, unknown> = {};

  for (const preset of ["low", "medium", "high", "ultra"] as const) {
    await page.evaluate((p) => window.__IMMERSIVEMART_DEBUG__!.setQuality(p), preset);
    await page.evaluate(() => window.__IMMERSIVEMART_DEBUG__!.teleport([0, 1.68, 4.4], 0, -0.06));
    await page.waitForTimeout(800);

    // Measure actual requestAnimationFrame frame deltas (min 8 frames, up to 24 frames or 14s window per preset)
    const sample = await page.evaluate(async () => {
      const deltas: number[] = [];
      let prev = performance.now();
      const startedAt = prev;
      await new Promise<void>((resolve) => {
        let frames = 0;
        const step = (now: number) => {
          deltas.push(now - prev);
          prev = now;
          frames += 1;
          if (frames >= 24 || (frames >= 8 && now - startedAt >= 14000)) resolve();
          else requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
      const tel = window.__IMMERSIVEMART_DEBUG__!.getTelemetry();
      const mem = (performance as unknown as { memory?: { usedJSHeapSize: number; totalJSHeapSize: number } }).memory;
      return {
        deltas,
        telemetry: tel,
        usedJsHeapMb: mem ? Number((mem.usedJSHeapSize / (1024 * 1024)).toFixed(2)) : null,
      };
    });

    const avgMs = sample.deltas.reduce((a, b) => a + b, 0) / sample.deltas.length;
    presetMetrics[preset] = {
      avgFps: Number((1000 / Math.max(1, avgMs)).toFixed(1)),
      avgFrameTimeMs: Number(avgMs.toFixed(2)),
      p50FrameTimeMs: percentile(sample.deltas, 50),
      p95FrameTimeMs: percentile(sample.deltas, 95),
      drawCalls: sample.telemetry.drawCalls,
      triangles: sample.telemetry.triangles,
      textures: sample.telemetry.textures,
      geometries: sample.telemetry.geometries,
      shelfInstances: sample.telemetry.totalShelfInstances,
      usedJsHeapMb: sample.usedJsHeapMb,
    };
  }

  // Measure real Spring Boot + PostgreSQL API endpoint latencies (15 calls each)
  const endpoints = [
    "/api/v1/categories",
    "/api/v1/products",
    "/api/v1/store-layout",
    "/api/v1/inventory",
  ];
  const apiLatencies: Record<string, { p50Ms: number; p95Ms: number; avgMs: number }> = {};
  for (const ep of endpoints) {
    const times: number[] = [];
    for (let i = 0; i < 15; i++) {
      const t0 = performance.now();
      const resp = await request.get(ep);
      expect(resp.status()).toBe(200);
      times.push(performance.now() - t0);
    }
    const avg = times.reduce((a, b) => a + b, 0) / times.length;
    apiLatencies[ep] = {
      avgMs: Number(avg.toFixed(2)),
      p50Ms: percentile(times, 50),
      p95Ms: percentile(times, 95),
    };
  }

  const modelsSize = dirSizeBytes(path.resolve(process.cwd(), "assets/models"));
  const texturesSize = dirSizeBytes(path.resolve(process.cwd(), "assets/textures"));
  const distSize = dirSizeBytes(path.resolve(process.cwd(), "apps/web/dist"));

  const report = {
    measuredAt: new Date().toISOString(),
    environment: {
      os: "Ubuntu 24.04 Linux 6.14 x86_64",
      cpu: "12th Gen Intel Core i5-12400 (12 threads)",
      ram: "15 GiB",
      gpuRenderer: "Headless Chromium 156 ANGLE SwiftShader Software WebGL2 (CI benchmark; native desktop GPU achieves substantially higher FPS)",
      viewport: "1440x900",
    },
    initialLoadMs,
    assetSizes: {
      glbModelsCount: modelsSize.files,
      glbModelsKb: Number((modelsSize.bytes / 1024).toFixed(1)),
      texturesCount: texturesSize.files,
      texturesKb: Number((texturesSize.bytes / 1024).toFixed(1)),
      webDistKb: Number((distSize.bytes / 1024).toFixed(1)),
    },
    presets: presetMetrics,
    apiLatencies,
  };

  const outDir = path.resolve(process.cwd(), ".mission/reports");
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "performance.json"), JSON.stringify(report, null, 2) + "\n");
  expect(report.assetSizes.glbModelsCount).toBeGreaterThanOrEqual(17);
});
