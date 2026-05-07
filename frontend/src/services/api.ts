import type { AnalysisResult } from "../types";

const BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? "";

export async function analyzeCSV(
  file: File,
  onProgress?: (pct: number) => void
): Promise<AnalysisResult> {
  const form = new FormData();
  form.append("file", file);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    xhr.upload.onprogress = (e) => {
      if (onProgress && e.lengthComputable) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(JSON.parse(xhr.responseText) as AnalysisResult);
      } else {
        const detail = (() => {
          try {
            return (JSON.parse(xhr.responseText) as { detail?: string }).detail ?? xhr.statusText;
          } catch {
            return xhr.statusText;
          }
        })();
        reject(new Error(detail));
      }
    };

    xhr.onerror = () => reject(new Error("네트워크 오류가 발생했습니다."));
    xhr.open("POST", `${BASE}/api/analyze`);
    xhr.send(form);
  });
}
