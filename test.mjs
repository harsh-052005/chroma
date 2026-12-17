import { chromium } from "playwright";
import assert from "node:assert/strict";
import { preview } from "vite";
const server = process.env.TEST_URL
  ? null
  : await preview({ preview: { host: "127.0.0.1", port: 4173 } });
const browser = await chromium.launch({
  channel: "chrome",
  args: [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
  ],
});
try {
  const p = await browser.newPage({ viewport: { width: 1360, height: 900 } });
  p.setDefaultTimeout(12000);
  p.on("pageerror", (e) => console.error(e));
  await p.goto(process.env.TEST_URL || server.resolvedUrls.local[0]);
  const btn = (name) => p.getByRole("button", { name, exact: true }).click();
  await p.waitForSelector("h1");
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(450);
  await btn("Start Camera");
  await p.waitForSelector(".save:enabled");
  await p.locator("video").click({ position: { x: 127, y: 200 } });
  await p.keyboard.press("Space");
  await p.getByText("Frozen").waitFor();
  const frozen = await p.locator("strong").allTextContents();
  await p.waitForTimeout(300);
  assert.deepEqual(await p.locator("strong").allTextContents(), frozen);
  console.log(frozen);
  await p.keyboard.press("s");
  await btn("Resume");
  await btn("Stop camera");
  await p.reload();
  await p.locator(".strip button").click();
  assert.deepEqual(await p.locator("strong").allTextContents(), frozen);
  for (const format of ["CSV", "PNG", "JSON"]) {
    await btn("Export");
    const [file] = await Promise.all([
      p.waitForEvent("download"),
      btn("Download " + format),
    ]);
    assert.equal(await file.failure(), null);
  }
  await btn("Close saved color");
  await p.setViewportSize({ width: 375, height: 810 });
  await p.waitForTimeout(400);
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );

  await p.evaluate(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException("denied", "NotAllowedError");
    };
  });
  await btn("Start Camera");
  await p.getByText(/Allow camera/).waitFor();
  await p.evaluate(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const canvas = document.createElement("canvas");
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext("2d");
      const draw = () => {
        ctx.fillStyle = "red";
        ctx.fillRect(0, 0, 640, 720);
        ctx.fillStyle = "blue";
        ctx.fillRect(640, 0, 640, 720);
      };
      draw();
      setInterval(draw, 100);
      return canvas.captureStream(10);
    };
  });
  await btn("Retry Camera");
  await p.waitForSelector(".save:enabled");
  await p.locator("video").click({ position: { x: 100, y: 180 } });
  const rgb = p.locator("strong").first();
  await p.waitForFunction(
    () => parseInt(document.querySelector("strong").textContent) > 245,
  );
  assert((await rgb.boundingBox()).y < 680);
  await btn("Settings");
  await p.getByLabel("Mirror camera").check();
  await btn("Close");
  await p.waitForFunction(
    () =>
      parseInt(document.querySelector("strong").textContent.split(",")[2]) >
      245,
  );
  await btn("Stop camera");
  console.log("Passed");
} finally {
  await browser.close();
  server?.httpServer.close();
}
