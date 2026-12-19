# PC Components

A Slovak storefront demo built with Vue 3, TypeScript and Pinia lets you browse PC parts and save a simulated order in your browser.

![Checkout for a sample €100 order](docs/checkout.png)

## Run locally

Use Node.js 24 and npm. The dev server prints the local URL under `/pc-eshop/`.

```sh
npm ci
npm run dev
```

Search for **Corsair Vengeance**, open the product, add it to the cart and check out. The receipt survives a refresh in the same browser. Hash routing keeps deep links working on static hosts. The [Pages demo](https://1parad0x.github.io/pc-eshop/) may run an older build.

## How totals work

Prices enter the cart in euros with up to two decimals. The calculator works in integer cents, rounds 20% tax once on the goods subtotal and adds €9.99 shipping through €500 inclusive. Free shipping above that threshold drops the total from €609.99 at €500 to €600.01 at €500.01. These are sample rules.

Checkout writes the receipt and empty cart together in localStorage. Version 2 receipts keep their own unit prices and totals. Older orders retain their recorded euro subtotal because the original app never saved tax or shipping. Unreadable records block writes to protect the history.

## Checks

```sh
npx playwright install chromium
npm run verify
```

This runs pricing and Pinia tests, `npm run build` (type check and Vite 7 production build) and a Chromium checkout against the built app.

No backend, payments, shipping or email. Clearing site data removes orders. Quantities range from 1 to 999 per item. Catalog data is illustrative and remote images may be unavailable. GPU reference specs come from [NVIDIA](https://www.nvidia.com/en-us/geforce/graphics-cards/50-series/rtx-5090/) and [AMD](https://www.amd.com/en/products/graphics/desktops/radeon/9000-series/amd-radeon-rx-9070xt.html).

By [1Parad0x](https://github.com/1Parad0x) · MIT
