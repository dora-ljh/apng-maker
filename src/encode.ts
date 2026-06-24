import UPNG from 'upng-js';
import {
  Output,
  WebMOutputFormat,
  BufferTarget,
  CanvasSource,
  QUALITY_LOW,
  QUALITY_MEDIUM,
  QUALITY_HIGH,
  type Quality,
} from 'mediabunny';

// ---------- 类型 ----------
export interface Frame {
  id: string;
  name: string;
  img: HTMLImageElement;
  url: string;
}

// 输出格式
export type OutputFormat = 'apng' | 'webm';
// WebM 画质档位
export type WebmQuality = 'low' | 'medium' | 'high';

export interface EncodeSettings {
  format: OutputFormat; // 输出格式
  width: number;
  height: number;
  delay: number; // 每帧延迟（毫秒）
  loop: number; // 循环次数，0 = 无限（仅 APNG）
  lossy: boolean; // 是否有损压缩（仅 APNG）
  colors: number; // 有损时允许的颜色数 2~256（仅 APNG）
  quality: WebmQuality; // WebM 画质（仅 WebM）
  transparent: boolean; // 是否保留透明通道（仅 WebM，VP9 alpha）
  bgColor: string; // 不保留透明时的填充背景色（仅 WebM）
}

export interface EncodeResult {
  format: OutputFormat;
  blob: Blob;
  url: string;
  size: number;
  width: number;
  height: number;
  frameCount: number;
}

// ---------- 把 File 读成 Frame ----------
export function loadImage(file: File): Promise<Frame> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ id: url, name: file.name, img, url });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('无法读取图片：' + file.name));
    };
    img.src = url;
  });
}

// ---------- 自然排序：img2 排在 img10 之前 ----------
export function naturalSort(frames: Frame[]): Frame[] {
  return [...frames].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }),
  );
}

// ---------- CRC32（PNG 标准实现，回填 acTL 后修正校验和）----------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes: Uint8Array, start: number, length: number): number {
  let c = 0xffffffff;
  for (let i = 0; i < length; i++) c = CRC_TABLE[(c ^ bytes[start + i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

// ---------- 回填 APNG 循环次数 ----------
// UPNG.encode 生成的 acTL 块 num_plays 固定为 0（无限循环）。
// 这里定位 acTL，把 data 偏移 4 处的 num_plays 改成 loop，并重算块 CRC。
function patchLoopCount(buffer: ArrayBuffer, loop: number): ArrayBuffer {
  const bytes = new Uint8Array(buffer);
  const dv = new DataView(buffer);
  let p = 8; // 跳过 8 字节 PNG 签名
  while (p + 8 <= bytes.length) {
    const len = dv.getUint32(p);
    const type = String.fromCharCode(bytes[p + 4], bytes[p + 5], bytes[p + 6], bytes[p + 7]);
    if (type === 'acTL') {
      dv.setUint32(p + 12, loop >>> 0); // data 起点 p+8，num_plays 在 +4
      const crc = crc32(bytes, p + 4, 4 + len); // CRC 覆盖 type + data
      dv.setUint32(p + 8 + len, crc);
      return buffer;
    }
    p += 12 + len; // len(4) + type(4) + data(len) + crc(4)
  }
  return buffer; // 单帧 PNG 不含 acTL，原样返回
}

// ---------- 校验 + 创建 canvas（APNG / WebM 共用）----------
function createCanvas(frames: Frame[], settings: EncodeSettings) {
  const { width, height, delay } = settings;
  if (!frames.length) throw new Error('请先添加图片');
  if (!(width > 0 && height > 0)) throw new Error('请填写有效的输出尺寸');
  if (!(delay > 0)) throw new Error('请填写有效的帧延迟');

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('无法创建 canvas 上下文');
  return { canvas, ctx };
}

// ---------- 把单帧画到 canvas（完成缩放）----------
// 不传 bgColor（APNG）保留透明；传 bgColor（WebM）先填背景再绘制。
function drawFrame(
  ctx: CanvasRenderingContext2D,
  frame: Frame,
  width: number,
  height: number,
  bgColor?: string,
) {
  ctx.clearRect(0, 0, width, height);
  if (bgColor) {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(frame.img, 0, 0, width, height);
}

// ---------- 合成 APNG ----------
export function encodeApng(frames: Frame[], settings: EncodeSettings): EncodeResult {
  const { width, height, delay, loop, lossy, colors } = settings;
  const { ctx } = createCanvas(frames, settings);

  // 逐帧画到 canvas 完成缩放，取出 RGBA 像素
  const buffers = frames.map((f) => {
    drawFrame(ctx, f, width, height); // 不填背景，保留透明
    return ctx.getImageData(0, 0, width, height).data.buffer;
  });

  const dels = buffers.map(() => delay);
  const cnum = lossy ? Math.min(256, Math.max(2, colors)) : 0;

  let apng = UPNG.encode(buffers, width, height, cnum, dels);
  if (loop !== 0) apng = patchLoopCount(apng, loop);

  const blob = new Blob([apng], { type: 'image/png' });
  return {
    format: 'apng',
    blob,
    url: URL.createObjectURL(blob),
    size: blob.size,
    width,
    height,
    frameCount: frames.length,
  };
}

// ---------- WebM 画质档位 → Mediabunny 码率常量 ----------
const QUALITY_MAP: Record<WebmQuality, Quality> = {
  low: QUALITY_LOW,
  medium: QUALITY_MEDIUM,
  high: QUALITY_HIGH,
};

// ---------- 合成 WebM（VP9 + 浏览器原生 WebCodecs）----------
export async function encodeWebm(
  frames: Frame[],
  settings: EncodeSettings,
): Promise<EncodeResult> {
  const { width, height, delay, quality, transparent, bgColor } = settings;

  if (typeof VideoEncoder === 'undefined') {
    throw new Error(
      '当前浏览器不支持 WebM 编码（需要 WebCodecs，请使用较新的 Chrome / Edge / Firefox / Safari）',
    );
  }

  const { canvas, ctx } = createCanvas(frames, settings);

  // 保留透明：用 VP9 的 alpha 通道（alpha 数据存入 WebM 的 BlockAdditional）。
  // 注意：部分桌面播放器对透明 WebM 支持有限，可能把透明区域显示成黑底。
  const output = new Output({ format: new WebMOutputFormat(), target: new BufferTarget() });
  const source = new CanvasSource(canvas, {
    codec: 'vp9',
    bitrate: QUALITY_MAP[quality],
    alpha: transparent ? 'keep' : 'discard',
  });

  // 帧率精确换算：不取整，时长严格取倒数，时间戳用索引乘以时长避免浮点累加漂移。
  const frameRate = 1000 / delay;
  const dur = 1 / frameRate;

  try {
    output.addVideoTrack(source, { frameRate });
    await output.start();
    for (let i = 0; i < frames.length; i++) {
      // 透明模式不填背景（保留 alpha）；否则用 bgColor 填充
      drawFrame(ctx, frames[i], width, height, transparent ? undefined : bgColor);
      await source.add(i * dur, dur); // 再捕获当前 canvas 内容（await 尊重背压）
    }
    await output.finalize();
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new Error(
      `WebM 编码失败：当前「输出尺寸 ${width}×${height} + 帧延迟 ${delay}ms（≈${Math.round(
        frameRate,
      )}fps）」可能超出了浏览器视频编码器的能力。请尝试调大帧延迟（降低帧率）或调小输出尺寸后重试。（底层信息：${detail}）`,
    );
  }

  const buffer = output.target.buffer;
  if (!buffer) throw new Error('WebM 编码失败：未生成有效数据');
  const blob = new Blob([buffer], { type: 'video/webm' });
  return {
    format: 'webm',
    blob,
    url: URL.createObjectURL(blob),
    size: blob.size,
    width,
    height,
    frameCount: frames.length,
  };
}

// ---------- 统一分发入口 ----------
export async function encode(frames: Frame[], settings: EncodeSettings): Promise<EncodeResult> {
  if (settings.format === 'webm') return encodeWebm(frames, settings);
  return encodeApng(frames, settings);
}

// ---------- 体积格式化 ----------
export function formatSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1024 / 1024).toFixed(2) + ' MB';
}
