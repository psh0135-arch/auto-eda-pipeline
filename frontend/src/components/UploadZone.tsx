import React, { useCallback } from "react";
import { useDropzone, FileRejection } from "react-dropzone";
import clsx from "clsx";

interface Props {
  onFile: (file: File) => void;
  loading: boolean;
}

export default function UploadZone({ onFile, loading }: Props) {
  const onDrop = useCallback(
    (accepted: File[], rejected: FileRejection[]) => {
      if (rejected.length > 0) return;
      if (accepted.length > 0) onFile(accepted[0]);
    },
    [onFile]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "text/csv": [".csv"] },
    multiple: false,
    disabled: loading,
    maxSize: 50 * 1024 * 1024,
  });

  return (
    <div
      {...getRootProps()}
      className={clsx(
        "relative flex flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed p-16 cursor-pointer transition-all duration-200",
        isDragActive
          ? "border-indigo-400 bg-indigo-950/40 scale-[1.01]"
          : "border-slate-600 bg-slate-900/50 hover:border-indigo-500 hover:bg-indigo-950/20",
        loading && "opacity-50 cursor-not-allowed"
      )}
    >
      <input {...getInputProps()} />

      <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-indigo-600/20">
        <svg className="h-10 w-10 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
        </svg>
      </div>

      <div className="text-center">
        <p className="text-lg font-semibold text-slate-200">
          {isDragActive ? "파일을 놓으세요" : "CSV 파일을 드래그하거나 클릭하여 업로드"}
        </p>
        <p className="mt-1 text-sm text-slate-500">최대 50MB · UTF-8, CP949 인코딩 자동 감지</p>
      </div>

      {loading && (
        <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-slate-950/70">
          <div className="flex flex-col items-center gap-3">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent" />
            <p className="text-sm text-indigo-300">분석 중...</p>
          </div>
        </div>
      )}
    </div>
  );
}
