import { useState, useCallback, useRef } from 'react';
import DropZone from './components/DropZone';
import FrameList from './components/FrameList';
import Controls from './components/Controls';
import {
  loadImage,
  naturalSort,
  encode,
  formatSize,
  type Frame,
  type EncodeSettings,
  type EncodeResult,
} from './encode';

const DEFAULT_SETTINGS: EncodeSettings = {
  format: 'apng',
  width: 0,
  height: 0,
  delay: 100,
  loop: 0,
  lossy: false,
  colors: 256,
  quality: 'high',
  transparent: true,
  bgColor: '#ffffff',
};

export default function App() {
  const [frames, setFrames] = useState<Frame[]>([]);
  const [settings, setSettings] = useState<EncodeSettings>(DEFAULT_SETTINGS);
  const [result, setResult] = useState<EncodeResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // 第一张图的原始尺寸，用于初始化默认输出尺寸
  const baseSize = useRef<{ w: number; h: number } | null>(null);
  const resultUrl = useRef<string | null>(null);

  const addFiles = useCallback(async (files: File[]) => {
    setError(null);
    try {
      const loaded = await Promise.all(files.map(loadImage));
      setFrames((prev) => naturalSort([...prev, ...loaded]));
      // 用第一张图初始化默认尺寸
      if (!baseSize.current && loaded.length) {
        const { naturalWidth: w, naturalHeight: h } = loaded[0].img;
        baseSize.current = { w, h };
        setSettings((s) => ({ ...s, width: w, height: h }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  const removeFrame = useCallback((id: string) => {
    setFrames((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target) URL.revokeObjectURL(target.url);
      const next = prev.filter((f) => f.id !== id);
      if (!next.length) baseSize.current = null;
      return next;
    });
  }, []);

  const clearFrames = useCallback(() => {
    frames.forEach((f) => URL.revokeObjectURL(f.url));
    baseSize.current = null;
    setFrames([]);
    setResult(null);
    setError(null);
  }, [frames]);

  const updateSettings = useCallback((patch: Partial<EncodeSettings>) => {
    setSettings((s) => ({ ...s, ...patch }));
  }, []);

  const generate = useCallback(() => {
    setError(null);
    setBusy(true);
    // 让“正在合成”状态先渲染，避免大图时界面无反馈
    setTimeout(async () => {
      try {
        const res = await encode(frames, settings);
        if (resultUrl.current) URL.revokeObjectURL(resultUrl.current);
        resultUrl.current = res.url;
        setResult(res);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setBusy(false);
      }
    }, 30);
  }, [frames, settings]);

  const isWebm = result?.format === 'webm';

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      <div className="mx-auto max-w-4xl px-4 py-10">
        <header className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            🎞️ 序列图片合成工具
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            把序列图片合成为动画 APNG 或 WebM 视频，全部在浏览器本地完成，图片不会上传到任何服务器。
          </p>
        </header>

        <div className="grid gap-6 md:grid-cols-[1fr_320px]">
          {/* 左侧：上传 + 帧列表 + 预览 */}
          <section>
            <DropZone onFiles={addFiles} disabled={busy} />
            <FrameList frames={frames} onRemove={removeFrame} onClear={clearFrames} />

            {error && (
              <div className="mt-6 rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300">
                {error}
              </div>
            )}

            {result && (
              <div className="mt-8">
                <h2 className="mb-3 text-lg font-semibold text-slate-900 dark:text-slate-50">
                  预览
                </h2>
                <div
                  className="rounded-xl border border-slate-200 p-3 text-center dark:border-slate-700"
                  style={{
                    background:
                      'repeating-conic-gradient(#e2e8f0 0% 25%, #f8fafc 0% 50%) 50% / 20px 20px',
                  }}
                >
                  {isWebm ? (
                    <video
                      src={result.url}
                      autoPlay
                      loop
                      muted
                      controls
                      playsInline
                      className="mx-auto max-w-full rounded"
                    />
                  ) : (
                    <img src={result.url} alt="APNG 预览" className="mx-auto max-w-full rounded" />
                  )}
                </div>
                <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                  {result.width} × {result.height} · {result.frameCount} 帧 ·{' '}
                  {formatSize(result.size)}
                </p>
                <a
                  href={result.url}
                  download={isWebm ? 'animation.webm' : 'animation.png'}
                  className="mt-3 inline-block rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white transition-colors hover:bg-blue-500"
                >
                  {isWebm ? '下载 WebM' : '下载 APNG'}
                </a>
              </div>
            )}
          </section>

          {/* 右侧：设置面板 */}
          <aside>
            <Controls
              settings={settings}
              onChange={updateSettings}
              onGenerate={generate}
              disabled={!frames.length}
              busy={busy}
            />
          </aside>
        </div>

        <footer className="mt-12 text-center text-xs text-slate-500 dark:text-slate-400">
          基于{' '}
          <a
            href="https://github.com/photopea/UPNG.js/"
            target="_blank"
            rel="noopener"
            className="text-blue-600 dark:text-blue-400"
          >
            UPNG.js
          </a>{' '}
          与{' '}
          <a
            href="https://mediabunny.dev/"
            target="_blank"
            rel="noopener"
            className="text-blue-600 dark:text-blue-400"
          >
            Mediabunny
          </a>{' '}
          构建 · 纯前端 · 无后端
        </footer>
      </div>
    </div>
  );
}
