# React Bits · Fractal Arena optional catalogue integration
Source copied byte-for-byte from DavidHDev/react-bits official repository (Git blobs):
- SpotlightCard.jsx: ae052fce900c0f1062db866a2997a0429b744a21
- SpotlightCard.css: a4c9b873b8d474aa671b74cde70384bc7ce93070
- ShinyText.jsx: 1048bc3d8089bca4e97dc545af228bce0687956d
- ShinyText.css: f9b79d729d60735d50f8d63f56757ec579dbe4c6
- LICENSE.md: 4069ce9d0ef1a712c93d6ce48ade5d5667e0f5ee
Upstream license retained in vendor/react-bits-LICENSE.md. MIT + Commons Clause permits use as part of an application; do not redistribute components alone. No stand-alone library export intended. 
Build: separately install exact esbuild 0.28.2, or point FA_ESBUILD_PATH at its package directory, then run node tools/build-react-bits.mjs from root. This produces vendor/react-bits-fa.js and vendor/react-bits-fa.css. The optional IIFE uses the existing global React 18 runtime; no duplicate copy or CDN. Load both outputs after React and before design-progress.js. 
Scope: selected Prism Matrix specimen in market catalogue only; no change to forge, wallet, offers, or equip/purchase actions. One-shot title sweep while visible and ambient spotlight for 1.2 seconds, then pointer/touch movement only. No canvas or WebGL wrapper. System and game's reduced-motion both disable decoration; plain original markup if bundle or required browser capabilities are absent.

Browser fixture: separately install Playwright core, or set FA_PLAYWRIGHT_PATH to its module directory; run node test/browser/react-bits-fixture.cjs. FA_REACT_BITS_USE_BUILD=1 uses the generated build/design-progress.js (after main build), instead of transforming source with esbuild. Optional FA_CHROME_PATH selects a locally installed Chrome; otherwise uses Chrome on Windows or Playwright's installed Chromium.
