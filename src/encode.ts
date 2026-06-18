import UPNG from 'upng-js';

// ---------- 类型 ----------
export interface Frame {
  id: string;
  name: string;
  img: HTMLImageElement;
  url: string;
}

export interface EncodeSettings {
  width: number;
  height: number;
  delay: number; // 每帧延迟（毫秒）
  loop: number; // 循环次数，0 = 无限
  lossy: boolean; // 是否有损压缩
  colors: number; // 有损时允许的颜色数 2~256
}

export interface EncodeResult {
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

// ---------- 合成 APNG ----------
export function encodeApng(frames: Frame[], settings: EncodeSettings): EncodeResult {
  const { width, height, delay, loop, lossy, colors } = settings;
  if (!frames.length) throw new Error('请先添加图片');
  if (!(width > 0 && height > 0)) throw new Error('请填写有效的输出尺寸');
  if (!(delay > 0)) throw new Error('请填写有效的帧延迟');

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('无法创建 canvas 上下文');

  // 逐帧画到 canvas 完成缩放，取出 RGBA 像素
  const buffers = frames.map((f) => {
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(f.img, 0, 0, width, height);
    return ctx.getImageData(0, 0, width, height).data.buffer;
  });

  const dels = buffers.map(() => delay);
  const cnum = lossy ? Math.min(256, Math.max(2, colors)) : 0;

  let apng = UPNG.encode(buffers, width, height, cnum, dels);
  if (loop !== 0) apng = patchLoopCount(apng, loop);

  const blob = new Blob([apng], { type: 'image/png' });
  return {
    blob,
    url: URL.createObjectURL(blob),
    size: blob.size,
    width,
    height,
    frameCount: frames.length,
  };
}

// ---------- 体积格式化 ----------
export function formatSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1024 / 1024).toFixed(2) + ' MB';
}
