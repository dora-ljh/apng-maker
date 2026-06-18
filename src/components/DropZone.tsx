import { useState, useCallback, useRef } from 'react';
import type { DragEvent } from 'react';

export default function DropZone({
  onFiles,
  disabled,
}: {
  onFiles: (files: File[]) => void;
  disabled?: boolean;
}) {
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrop = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setDragActive(false);
      if (disabled) return;
      const files = Array.from(e.dataTransfer.files ?? []).filter((f) =>
        f.type.startsWith('image/'),
      );
      if (files.length) onFiles(files);
    },
    [onFiles, disabled],
  );

  return (
    <div
      onClick={() => fileInputRef.current?.click()}
      onDragEnter={(e) => {
        e.preventDefault();
        setDragActive(true);
      }}
      onDragOver={(e) => e.preventDefault()}
      onDragLeave={(e) => {
        e.preventDefault();
        setDragActive(false);
      }}
      onDrop={handleDrop}
      className={`cursor-pointer rounded-xl border-2 border-dashed p-10 text-center transition-colors ${
        dragActive
          ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/30'
          : 'border-slate-300 hover:border-slate-400 dark:border-slate-700 dark:hover:border-slate-600'
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          if (files.length) onFiles(files);
          e.target.value = '';
        }}
        disabled={disabled}
      />
      <p className="text-slate-600 dark:text-slate-300">
        拖拽图片到此处，或
        <span className="mx-1 font-medium text-blue-600 dark:text-blue-400">点击选择</span>
      </p>
      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
        支持 PNG / JPG / WebP 等，默认按文件名自然排序，图片不会上传。
      </p>
    </div>
  );
}
