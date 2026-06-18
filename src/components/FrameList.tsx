import type { Frame } from '../encode';

export default function FrameList({
  frames,
  onRemove,
  onClear,
}: {
  frames: Frame[];
  onRemove: (id: string) => void;
  onClear: () => void;
}) {
  if (!frames.length) return null;

  return (
    <div className="mt-6">
      <div className="mb-2 flex items-center justify-between text-sm text-slate-500 dark:text-slate-400">
        <span>{frames.length} 帧</span>
        <button
          type="button"
          onClick={onClear}
          className="text-red-600 hover:text-red-500 dark:text-red-400"
        >
          清空
        </button>
      </div>
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
        {frames.map((f, i) => (
          <li
            key={f.id}
            className="relative rounded-lg border border-slate-200 bg-white p-1.5 text-center dark:border-slate-700 dark:bg-slate-800"
          >
            <span className="absolute left-1 top-1 rounded bg-black/60 px-1.5 text-[11px] text-white">
              {i + 1}
            </span>
            <button
              type="button"
              onClick={() => onRemove(f.id)}
              title="移除"
              className="absolute right-1 top-1 rounded bg-black/60 px-1.5 text-[11px] leading-tight text-red-300 hover:text-red-200"
            >
              ✕
            </button>
            <img
              src={f.url}
              alt={f.name}
              className="h-16 w-full rounded object-contain"
              style={{
                background:
                  'repeating-conic-gradient(#e2e8f0 0% 25%, #f8fafc 0% 50%) 50% / 14px 14px',
              }}
            />
            <span className="mt-1 block truncate text-[11px] text-slate-500 dark:text-slate-400">
              {f.name}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
