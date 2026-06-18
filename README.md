# 🎞️ APNG Maker

[简体中文](./README.zh-CN.md)

Combine a sequence of images into an animated **APNG** entirely in your browser. Images are **never uploaded** — everything runs locally. Deployable as a static site (GitHub Pages, etc.).

## Features

- Drag & drop or pick multiple images, sorted by filename naturally (`img2` before `img10`)
- Uniform frame delay
- Loop count (0 = infinite)
- Output resize
- Lossless / lossy compression (limit colors to shrink file size)
- Live preview + file size + one-click download

## Tech stack

React 18 · TypeScript · Vite 6 · Tailwind CSS v4 · pnpm · [UPNG.js](https://github.com/photopea/UPNG.js/) (encoding) · [pako](https://github.com/nodeca/pako) (deflate)

> `UPNG.encode()` does not expose a loop parameter (its `acTL.num_plays` is hardcoded to 0 = infinite).
> `src/encode.ts` patches the `acTL` chunk after encoding — rewriting `num_plays` and recomputing the CRC32 — to support a custom loop count.

## Development

```bash
pnpm install
pnpm dev        # start dev server
pnpm build      # type-check + build to dist/
pnpm preview    # preview the production build
```
