import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.setDefaultTimeout(7000);
const key = (k) => page.keyboard.press(k);
const slide = async (n, step, reveal = false) => {
  await page.waitForURL((url) => url.hash === "#slide-" + n);
  await page.waitForFunction(
    (expected) =>
      document.querySelector(".stage #step")?.textContent === expected,
    String(reveal) + " / " + step,
  );
  assert.equal(await page.locator(".stage .slide").count(), 1);
};
const link = (name) => page.getByRole("link", { name, exact: true }).click();
try {
  await page.goto("http://localhost:3000/lectures/01");
  await page.waitForSelector(".stage [data-slide-animation]");
  await page.waitForFunction(
    () => Number(document.querySelector("#clock")?.dataset.tick) > 0,
  );
  await page.getByRole("button", { name: "Votes 0" }).click();
  await page.getByLabel("Response").fill("Monday");
  await page.getByLabel("Response").press("Backspace");
  await page.getByLabel("Response").blur();
  await page.locator("#scroller").evaluate((e) => (e.scrollTop = 85));
  const t = await page.locator("#clock").evaluate((e) => {
    e.dispatchEvent(new CustomEvent("slide-animation-pause", { detail: true }));
    return e.dataset.tick;
  });
  const items = page.locator(".stage #question > div");
  const boxes = () =>
    items.evaluateAll((nodes) =>
      nodes.map((node) => node.getBoundingClientRect().toJSON()),
    );
  await page.evaluate(() => document.fonts.ready.then(() => true));
  const initial = await boxes();
  assert.equal(initial.length, 3);
  assert(initial.every(({ height }) => height > 0));
  for (const [direction, step] of [
    [null, 0],
    ["ArrowRight", 1],
    ["ArrowRight", 2],
    ["ArrowLeft", 1],
  ]) {
    if (direction) await key(direction);
    await slide(1, step);
    assert.deepEqual(
      await boxes(),
      initial,
      "Revealing content moved the layout",
    );
    for (let i = 0; i < initial.length; i++) {
      assert.equal(await items.nth(i).isVisible(), i <= step);
      assert.equal(await items.nth(i).evaluate((node) => node.inert), i > step);
    }
    assert.equal(
      await page.getByRole("button", { name: "The lower path" }).count(),
      step === 2 ? 1 : 0,
    );
  }
  await link("Middle");
  await slide(2, 0);
  await key("ArrowRight");
  await slide(2, 0, true);
  await key("Shift+g");
  const dialog = page.getByRole("dialog", { name: "Slide map" });
  await dialog.waitFor();
  assert.equal(await dialog.locator("[data-node]").count(), 4);
  assert.equal(
    await dialog.locator("[aria-current=page]").getAttribute("data-node"),
    "2",
  );
  await dialog.getByRole("button", { name: "Nearby" }).click();
  const previews = dialog.locator(".nearby-card");
  assert.equal(await previews.count(), 3);
  assert.equal(await dialog.locator(".map-node").count(), 0);
  assert.equal(
    await previews.locator(".nearby-window[inert] .slide").count(),
    3,
  );
  assert.equal(
    await previews
      .locator("h1")
      .allTextContents()
      .then((t) => t.join(",")),
    "Middle,Start,End",
  );
  assert.equal(
    await previews
      .locator("#step")
      .allTextContents()
      .then((t) => t.join(",")),
    "true / 0,false / 1,false / 0",
  );
  const checkLayout = async () => {
    await page.waitForFunction(() => {
      const canvas = document
        .querySelector(".map-canvas")
        .getBoundingClientRect();
      const cards = Array.from(document.querySelectorAll(".nearby-card"));
      return cards.every((card) => {
        const box = card.getBoundingClientRect();
        const label = card
          .querySelector(".nearby-caption")
          .getBoundingClientRect();
        const slide = card
          .querySelector(".nearby-window")
          .getBoundingClientRect();
        return (
          box.left >= canvas.left &&
          box.right <= canvas.right &&
          slide.width > 100 &&
          label.top >= slide.bottom - 1 &&
          Math.abs(slide.width / slide.height - 16 / 9) < 0.01
        );
      });
    });
  };
  await checkLayout();
  await page.setViewportSize({ width: 480, height: 780 });
  await checkLayout();
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.waitForSelector(".nearby-routes > path", { state: "detached" });
  await checkLayout();
  // A horizontal SVG path has a zero-height layout box despite its wide stroke.
  // Hit the rendered curve with a real pointer at its arc-length midpoint.
  const point = await dialog
    .locator('[data-to="3"] .map-route')
    .evaluate((path) => {
      const p = path
        .getPointAtLength(path.getTotalLength() / 2)
        .matrixTransform(path.getScreenCTM());
      return { x: p.x, y: p.y };
    });
  await page.mouse.click(point.x, point.y);
  await slide(3, 0);
  await key("ArrowRight");
  await slide(4, 0);
  await key("Backspace");
  await slide(2, 0, true);
  await page.getByRole("link", { name: /Return to Start/ }).click();
  await slide(1, 1);
  assert.equal(await page.getByLabel("Response").inputValue(), "Monda");
  assert.equal(
    await page.locator("#scroller").evaluate((e) => e.scrollTop),
    85,
  );
  assert.equal(await page.locator("#clock").getAttribute("data-tick"), t);
  assert.equal(await page.getByRole("button", { name: "Votes 1" }).count(), 1);
  await key("Shift+g");
  await dialog.getByRole("button", { name: "Nearby" }).click();
  await dialog.getByRole("button", { name: "4 · Extra" }).click();
  await slide(4, 0);
  await key("Backspace");
  await slide(1, 1);
  await key("Shift+g");
  await dialog.getByRole("searchbox").fill("Middle");
  await key("Enter");
  await slide(2, 0, true);
  await key("Backspace");
  await slide(1, 1);
  await key("ArrowRight");
  await slide(1, 2);
  await key("ArrowRight");
  await slide(2, 0, true);
  assert.deepEqual(errors, []);
  console.log(
    "Nested returns, slide previews, responsive layout, clicked arrows, search, progressive reveals, form state, scroll and animation passed.",
  );
} catch (error) {
  console.error(
    page.url(),
    errors,
    (await page.locator("body").innerText()).slice(0, 750),
  );
  throw error;
} finally {
  await browser.close();
}
