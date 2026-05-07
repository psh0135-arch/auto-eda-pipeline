import axios from "axios";

const BASE = import.meta.env.VITE_API_URL || "";

export async function analyzeCSV(file, onProgress) {
  const form = new FormData();
  form.append("file", file);

  const res = await axios.post(`${BASE}/api/analyze`, form, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress: (e) => {
      if (onProgress && e.total) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    },
  });
  return res.data;
}
