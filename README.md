# Midnight Service

A single-screen nigiri menu built with Three.js and Vite. The rice grains, fish, garnish and textures are generated locally. Fonts are bundled through Fontsource.

## Run locally

Use Node.js 22 and run `npm ci`, then `npm run dev`. For a static build run `npm run build` and serve the `dist` directory.

## Explore

- Click the nigiri or choose **Pull apart** to see each ingredient. Drag to rotate.
- Use the arrows, keyboard arrow keys, swipe or choose a dish in **Menu**.
- Motion respects the device’s reduced-motion setting.
- Add items, change quantities in the bag and download a 2400 × 3000 PNG order poster. Orders exist only in the current tab until reload. No checkout or payment service is connected.

## Customize

Edit dish names, prices, ingredient labels and backgrounds in `menu.js`. The matching geometry and textures live in `sushi.js`. The rendering requires WebGL 2.
