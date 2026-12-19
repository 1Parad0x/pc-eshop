import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";

const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
const browser = await chromium.launch();
try {
  const url = server.resolvedUrls.local[0] + "#/";
  const page = await browser.newPage({
    reducedMotion: "reduce",
    viewport: { width: 1280, height: 860 },
  });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route(/^https:/, (route) => route.abort());
  async function resize(width, height) {
    await page.setViewportSize({ width, height });
    // Let responsive styles settle before measuring geometry.
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
  }
  const checkTotal = async () => {
    await page.waitForSelector(".total-value");
    assert.equal(await page.innerText(".total-value"), "129.99 €");
  };
  const capture = async (name) => {
    if (process.env.SCREENSHOTS)
      await page.screenshot({
        path: process.env.SCREENSHOTS + "/" + name + ".png",
        fullPage: true,
        animations: "disabled",
      });
  };

  await page.goto(url);
  await page.waitForSelector(".hero-btn");
  await resize(320, 720);
  const clipped = await page.locator(".hero-btn, .feature-card").evaluateAll(nodes =>
    nodes.some(node => node.getBoundingClientRect().right > innerWidth),
  );
  assert.equal(clipped, false, "Home page content exceeds the viewport");
  await page.press(".hero-btn", "Enter");
  await page.waitForSelector(".products-view");
  await page.goto(url + "products/1bad");
  await page.waitForSelector(".not-found");
  await page.goto(url + "products");
  await page.waitForSelector(".product-card");
  for (const width of [1280, 360, 1024, 1440]) {
    await resize(width, 860);
    const outside = await page
      .locator(".product-card")
      .evaluateAll(
        (cards) =>
          cards.filter(
            (card) => card.getBoundingClientRect().right > innerWidth,
          ).length,
      );
    assert.equal(outside, 0, "Catalog overflow at " + width + "px");
  }
  await page.click(".category-btn:has-text('RAM')");
  await page.fill(".search-input", "unknown");
  await page.click(".no-products button");
  await page.fill(".search-input", "corsair vengeance");
  await page.click(".product-title-link");
  await page.waitForSelector(".main-image .missing-image");
  await page.reload();
  await page.click(".btn-add-to-cart");
  assert.equal(await page.innerText(".cart-badge"), "1");
  await page.goBack();
  await page.waitForSelector(".products-view");
  await page.click(".cart-button");
  await page.press(".remove-btn", "Enter");
  await page.waitForSelector(".empty-cart");
  assert.equal(await page.locator(".cart-badge").count(), 0);
  await page.reload();
  await page.waitForSelector(".empty-cart");
  await page.goto(url + "products/3");
  await page.click(".btn-add-to-cart");
  await page.click(".cart-button");
  const input = page.locator(".quantity-input");
  for (const [value, expected] of [
    ["2", "2"],
    ["1.5", "2"],
    ["-1", "2"],
    ["1000", "2"],
    ["1", "1"],
  ]) {
    await input.fill(value);
    await input.press("Tab");
    assert.equal(await input.inputValue(), expected);
    assert.equal(await page.innerText(".cart-badge"), expected);
  }
  await checkTotal();
  await resize(360, 800);
  const gap = await page.evaluate(() => {
    const nav = document.querySelector(".nav-links").getBoundingClientRect();
    const cart = document.querySelector(".cart-button").getBoundingClientRect();
    return cart.left - nav.right;
  });
  assert.ok(gap >= 0, "Mobile navigation overlaps the cart");
  await capture("cart-mobile");
  await page.click(".buy-btn");
  await checkTotal();
  await capture("checkout-mobile");
  await resize(1280, 860);
  await capture("checkout");
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw Error("quota");
    };
  });
  await page.press(".submit-btn", "Enter");
  await page.waitForSelector("[role=alert]");
  await checkTotal();
  assert.equal(await page.locator(".order-success").count(), 0);
  await page.reload();
  await page.locator("form").evaluate((form) => {
    form.requestSubmit();
    form.requestSubmit();
  });
  await page.waitForSelector(".order-success");
  await checkTotal();
  await page.reload();
  await page.waitForSelector(".order-success");
  await checkTotal();
  await capture("receipt");
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("cart")),
  );
  assert.equal(saved.orders.length, 1);
  assert.equal(saved.orders[0].totalCents, 12999);
  assert.deepEqual(saved.items, []);
  await page.goto(url + "checkout");
  await page.waitForSelector(".empty-checkout");
  assert.deepEqual(errors, []);
  console.log("Chromium checkout passed, including failure, retry and reload");
} finally {
  await browser.close();
  await server.close();
}
