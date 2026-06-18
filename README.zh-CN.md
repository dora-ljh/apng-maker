# 🎞️ APNG 合成工具

[English](./README.md)

把一组序列图片合成为动画 **APNG**。**纯前端**实现，图片**不会上传**服务器，可直接部署为静态站（GitHub Pages 等）。

## 功能

- 拖拽 / 选择多张图片，默认按**文件名自然排序**（`img2` 排在 `img10` 前）
- 统一**帧延迟**
- **循环次数**（0 = 无限循环）
- **输出尺寸缩放**
- **无损 / 有损**压缩（有损可限制颜色数，显著减小体积）
- 实时预览 + 文件体积 + 一键下载

## 技术栈

React 18 · TypeScript · Vite 6 · Tailwind CSS v4 · pnpm · [UPNG.js](https://github.com/photopea/UPNG.js/)（编码）· [pako](https://github.com/nodeca/pako)（deflate 压缩）

> `UPNG.encode()` 不暴露循环参数，其 `acTL` 块的 `num_plays` 固定为 0（无限循环）。
> `src/encode.ts` 在编码后定位 `acTL` 块、回填 `num_plays` 并重算 CRC32，从而支持自定义循环次数。

## 开发

```bash
pnpm install
pnpm dev        # 启动开发服务器
pnpm build      # 类型检查 + 构建到 dist/
pnpm preview    # 预览生产构建
```
