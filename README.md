# 🎞️ APNG Maker

[简体中文](./README.zh-CN.md)

Combine a sequence of images into an animated **APNG** or a **WebM** video entirely in your browser. Images are **never uploaded** — everything runs locally. Deployable as a static site (GitHub Pages, etc.).

## Features

- Drag & drop or pick multiple images, sorted by filename naturally (`img2` before `img10`)
- Export as **APNG** or **WebM (VP9)**
- Uniform frame delay
- Loop count (0 = infinite) — APNG only
- Output resize
- Lossless / lossy compression (limit colors to shrink file size) — APNG only
- WebM quality presets (low / medium / high)
- Live preview + file size + one-click download

## Transparency

- **APNG** keeps the alpha channel natively.
- **WebM** keeps transparency via the **VP9 alpha channel** (the alpha data is stored in the WebM `BlockAdditional` element). Choose **Keep transparency** or fill a **solid background color** in the settings.
  - It renders correctly in the in-app preview and in `<video>` on Chrome / Edge / Firefox.
  - Whether `alpha: 'keep'` can actually be encoded depends on the browser's WebCodecs `VideoEncoder`; if it isn't supported, a friendly error is shown and APNG is unaffected.

## Tech stack

React 18 · TypeScript · Vite 6 · Tailwind CSS v4 · pnpm · [UPNG.js](https://github.com/photopea/UPNG.js/) (APNG encoding) · [pako](https://github.com/nodeca/pako) (deflate) · [Mediabunny](https://mediabunny.dev/) + native [WebCodecs](https://developer.mozilla.org/en-US/docs/Web/API/WebCodecs_API) (WebM encoding)

> `UPNG.encode()` does not expose a loop parameter (its `acTL.num_plays` is hardcoded to 0 = infinite).
> `src/encode.ts` patches the `acTL` chunk after encoding — rewriting `num_plays` and recomputing the CRC32 — to support a custom loop count.
>
> WebM is encoded frame-by-frame from a canvas via Mediabunny's `CanvasSource` (`codec: 'vp9'`, `alpha: 'keep' | 'discard'`). The frame rate is derived exactly as `1000 / delay` (no rounding), with each frame's duration set to `1 / frameRate`.

## Development

```bash
pnpm install
pnpm dev        # start dev server
pnpm build      # type-check + build to dist/
pnpm preview    # preview the production build
```
