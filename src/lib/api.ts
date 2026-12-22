import { client } from "./neon";

const apiUrl = (import.meta.env.VITE_NEON_FUNCTION_URL ?? "").replace(/\/$/, "");

async function call(path: string, init: RequestInit = {}) {
  if (!apiUrl) throw new Error("Missing VITE_NEON_FUNCTION_URL");
  const { data } = await client.auth.getSession();
  const token = data?.session?.token;
  if (!token) throw new Error("not signed in");
  const res = await fetch(`${apiUrl}${path}`, {
    ...init,
    headers: { ...init.headers, authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`api ${res.status}`);
  return res;
}

export async function uploadImage(file: File, folder: "plans" | "profiles") {
  const body = new FormData();
  body.append("file", file);
  body.append("folder", folder);
  return (await (await call("/upload", { method: "POST", body })).json()) as {
    url: string;
    key: string;
  };
}

