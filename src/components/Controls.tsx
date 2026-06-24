import type { EncodeSettings } from '../encode';

export default function Controls({
  settings,
  onChange,
  onGenerate,
  disabled,
  busy,
}: {
  settings: EncodeSettings;
  onChange: (patch: Partial<EncodeSettings>) => void;
  onGenerate: () => void;
  disabled: boolean;
  busy: boolean;
}) {
  const labelCls = 'block text-sm font-medium text-slate-700 dark:text-slate-200';
  const hintCls = 'mt-1 text-xs text-slate-500 dark:text-slate-400';
  const inputCls =
    'mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100';

  const isWebm = settings.format === 'webm';

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800/50">
      <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-slate-50">合成设置</h2>

      <div className="space-y-4">
        {/* 输出格式 */}
        <div>
          <label className={labelCls}>输出格式</label>
          <select
            value={settings.format}
            onChange={(e) => onChange({ format: e.target.value as EncodeSettings['format'] })}
            className={inputCls}
          >
            <option value="apng">APNG（动画 PNG，保留透明）</option>
            <option value="webm">WebM（VP9 视频，体积小）</option>
          </select>
        </div>

        {/* 帧延迟（两种格式共用） */}
        <div>
          <label className={labelCls}>帧延迟（毫秒）</label>
          <input
            type="number"
            min={1}
            step={10}
            value={settings.delay}
            onChange={(e) => onChange({ delay: Number(e.target.value) })}
            className={inputCls}
          />
          <p className={hintCls}>所有帧统一时长。100ms ≈ 10 fps</p>
        </div>

        {/* 输出尺寸（两种格式共用） */}
        <fieldset className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
          <legend className="px-1 text-sm font-medium text-slate-700 dark:text-slate-200">
            输出尺寸（像素）
          </legend>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={1}
              placeholder="宽"
              value={settings.width || ''}
              onChange={(e) => onChange({ width: Number(e.target.value) })}
              className={inputCls}
            />
            <span className="text-slate-400">×</span>
            <input
              type="number"
              min={1}
              placeholder="高"
              value={settings.height || ''}
              onChange={(e) => onChange({ height: Number(e.target.value) })}
              className={inputCls}
            />
          </div>
          <p className={hintCls}>默认取第一张图片尺寸</p>
        </fieldset>

        {/* APNG 专属设置 */}
        {!isWebm && (
          <>
            <div>
              <label className={labelCls}>循环次数</label>
              <input
                type="number"
                min={0}
                step={1}
                value={settings.loop}
                onChange={(e) => onChange({ loop: Number(e.target.value) })}
                className={inputCls}
              />
              <p className={hintCls}>0 = 无限循环；3 = 播放 3 次后停止</p>
            </div>

            <fieldset className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
              <legend className="px-1 text-sm font-medium text-slate-700 dark:text-slate-200">
                压缩方式
              </legend>
              <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                <input
                  type="radio"
                  name="compress"
                  checked={!settings.lossy}
                  onChange={() => onChange({ lossy: false })}
                />
                无损（体积大、画质完美）
              </label>
              <label className="mt-2 flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                <input
                  type="radio"
                  name="compress"
                  checked={settings.lossy}
                  onChange={() => onChange({ lossy: true })}
                />
                有损（限制颜色数，体积小）
              </label>
              {settings.lossy && (
                <div className="mt-3 pl-6">
                  <label className={labelCls}>颜色数（2~256）</label>
                  <input
                    type="number"
                    min={2}
                    max={256}
                    value={settings.colors}
                    onChange={(e) => onChange({ colors: Number(e.target.value) })}
                    className={inputCls}
                  />
                </div>
              )}
            </fieldset>
          </>
        )}

        {/* WebM 专属设置 */}
        {isWebm && (
          <>
            <div>
              <label className={labelCls}>画质</label>
              <select
                value={settings.quality}
                onChange={(e) =>
                  onChange({ quality: e.target.value as EncodeSettings['quality'] })
                }
                className={inputCls}
              >
                <option value="low">低（体积最小）</option>
                <option value="medium">中（均衡）</option>
                <option value="high">高（画质最好）</option>
              </select>
            </div>

            <fieldset className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
              <legend className="px-1 text-sm font-medium text-slate-700 dark:text-slate-200">
                背景
              </legend>
              <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                <input
                  type="radio"
                  name="webm-bg"
                  checked={settings.transparent}
                  onChange={() => onChange({ transparent: true })}
                />
                保留透明（VP9 alpha）
              </label>
              <label className="mt-2 flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                <input
                  type="radio"
                  name="webm-bg"
                  checked={!settings.transparent}
                  onChange={() => onChange({ transparent: false })}
                />
                纯色背景
              </label>
              {!settings.transparent && (
                <div className="mt-3 pl-6">
                  <label className={labelCls}>背景色</label>
                  <input
                    type="color"
                    value={settings.bgColor}
                    onChange={(e) => onChange({ bgColor: e.target.value })}
                    className="mt-1 h-10 w-full cursor-pointer rounded-lg border border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-800"
                  />
                  <p className={hintCls}>透明区域将填充此颜色</p>
                </div>
              )}
            </fieldset>
          </>
        )}

        <button
          type="button"
          onClick={onGenerate}
          disabled={disabled || busy}
          className="w-full rounded-lg bg-blue-600 px-4 py-2.5 font-semibold text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? '正在合成…' : isWebm ? '合成 WebM' : '合成 APNG'}
        </button>
      </div>
    </div>
  );
}
