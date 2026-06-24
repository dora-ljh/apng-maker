# 🎞️ APNG 合成工具

[English](./README.md)

把一组序列图片合成为动画 **APNG** 或 **WebM** 视频。**纯前端**实现，图片**不会上传**服务器，可直接部署为静态站（GitHub Pages 等）。

## 功能

- 拖拽 / 选择多张图片，默认按**文件名自然排序**（`img2` 排在 `img10` 前）
- 可导出 **APNG** 或 **WebM（VP9）**
- 统一**帧延迟**
- **循环次数**（0 = 无限循环）—— 仅 APNG
- **输出尺寸缩放**
- **无损 / 有损**压缩（有损可限制颜色数，显著减小体积）—— 仅 APNG
- WebM **画质档位**（低 / 中 / 高）
- 实时预览 + 文件体积 + 一键下载

## 透明通道

- **APNG** 原生保留 alpha 透明通道。
- **WebM** 通过 **VP9 alpha 通道**保留透明（alpha 数据存放在 WebM 的 `BlockAdditional` 元素中）。可在设置里选择**保留透明**或填充**纯色背景**。
  - 在应用内预览及 Chrome / Edge / Firefox 的 `<video>` 中能正确显示透明。
  - 能否真正编码出 `alpha: 'keep'` 取决于浏览器的 WebCodecs `VideoEncoder`；若不支持会给出友好提示，且不影响 APNG。

## 技术栈

React 18 · TypeScript · Vite 6 · Tailwind CSS v4 · pnpm · [UPNG.js](https://github.com/photopea/UPNG.js/)（APNG 编码）· [pako](https://github.com/nodeca/pako)（deflate 压缩）· [Mediabunny](https://mediabunny.dev/) + 浏览器原生 [WebCodecs](https://developer.mozilla.org/en-US/docs/Web/API/WebCodecs_API)（WebM 编码）

> `UPNG.encode()` 不暴露循环参数，其 `acTL` 块的 `num_plays` 固定为 0（无限循环）。
> `src/encode.ts` 在编码后定位 `acTL` 块、回填 `num_plays` 并重算 CRC32，从而支持自定义循环次数。
>
> WebM 由 canvas 逐帧经 Mediabunny 的 `CanvasSource`（`codec: 'vp9'`、`alpha: 'keep' | 'discard'`）编码。帧率严格按 `1000 / delay` 换算（不取整），每帧时长取 `1 / frameRate`。

## 开发

```bash
pnpm install
pnpm dev        # 启动开发服务器
pnpm build      # 类型检查 + 构建到 dist/
pnpm preview    # 预览生产构建
```
