import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { chromium } from "playwright-core";
import { abi } from "genlayer-js";

const root = resolve("dist");
const mime = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml" };
const server = createServer(async (req, res) => {
  try {
    const path = resolve(root, "." + (req.url === "/" ? "/index.html" : req.url));
    assert(path.startsWith(root + sep));
    res.setHeader("Content-Type", mime[extname(path)] || "application/octet-stream");
    res.end(await readFile(path));
  } catch { res.writeHead(404).end(); }
});
await new Promise((resolve, reject) => {
  server.on("error", reject);
  server.listen(0, "127.0.0.1", resolve);
});
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.ACCESSCOVENANT_CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    headless: true,
  });
  const origin = "http://127.0.0.1:" + server.address().port;
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  let response = { found: false };
  let requested = 0;
  await page.route("**/*", route => {
    const url = route.request().url();
    if (url.startsWith(origin + "/")) return route.continue();
    if (url !== "https://studio.genlayer.com/api") return route.abort();
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: {
      "access-control-allow-origin": "*", "access-control-allow-methods": "POST, OPTIONS",
      "access-control-allow-headers": "content-type",
    } });
    const request = route.request().postDataJSON();
    assert.equal(request.method, "gen_call");
    assert.equal(request.params[0].transaction_hash_variant, "latest-final");
    assert.equal(request.params[0].to.toLowerCase(), "0x6f8762af72a2646d000fc101a2ff81322108be0d");
    requested++;
    return route.fulfill({
      headers: { "access-control-allow-origin": "*" },
      ...(response === null ? { status: 403, body: "Forbidden" } : {
        json: { jsonrpc: "2.0", id: request.id, result: "0x" + Buffer.from(abi.calldata.encode(response)).toString("hex") },
      }),
    });
  });
  await mkdir("artifacts/frontend", { recursive: true });
  for (const [width, height] of [[1440, 900], [768, 1024], [390, 844], [320, 720]]) {
    await page.setViewportSize({ width, height });
    await page.goto(origin);
    await page.getByRole("heading", { level: 1 }).waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, "Horizontal overflow at " + width);
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior), "auto");
    await page.keyboard.press("Tab");
    assert(await page.locator(":focus-visible").count(), "Keyboard focus should be visible");
    await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
    const violations = await page.evaluate(async () => (await axe.run({ runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } })).violations);
    assert.deepEqual(violations.map(({ id, nodes }) => ({ id, nodes: nodes.map(node => ({ target: node.target, summary: node.failureSummary })) })), []);
    if ([1440, 390].includes(width)) await page.screenshot({ path: "artifacts/frontend/local-" + width + ".png", fullPage: true });
  }
  await page.getByLabel("CASE IDENTIFIER").fill("qa-case");
  await page.getByRole("button", { name: "Read finalized record" }).click();
  await page.getByText("No finalized case found for this ID.").waitFor();
  response = {
    found: true, verdict: "REVIEW REQUIRED", evidence_excerpt: "Synthetic browser QA example.",
    evidence_url: "https://www.adobe.com/trust/accessibility/conformance/adobe-developer-distribution-2026-acr.html",
    evidence_digest: "", findings: "[]",
  };
  await page.getByRole("button", { name: "Read finalized record" }).click();
  await page.getByText("qa-case · REVIEW REQUIRED").waitFor();
  response = null;
  await page.getByRole("button", { name: "Read finalized record" }).click();
  await page.getByText(/Record unavailable/).waitFor();
  assert.equal(await page.getByText("qa-case · REVIEW REQUIRED").count(), 0);
  await page.getByText("Submit an assessment", { exact: true }).click();
  await page.getByRole("button", { name: /request fee quote/ }).click();
  await page.getByText(/browser with an EIP-1193 wallet/).waitFor();
  await page.evaluate(() => {
    window.ethereum = { request: async ({ method }) => {
      if (method === "eth_chainId") return "0x1";
      throw new Error("Must stop before requesting an account on the wrong chain");
    } };
  });
  await page.getByRole("button", { name: /request fee quote/ }).click();
  await page.getByText(/Select Hosted Studionet/).waitFor();
  assert(requested >= 3);
  assert.deepEqual(errors, []);
  console.log("Passed: four responsive viewports, axe WCAG A/AA, keyboard focus, reduced motion, finalized lookup, missing case, RPC error, no wallet, wrong chain.");
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
