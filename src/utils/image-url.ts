export const ALLOWED_IMAGE_HOSTS = ["avatars.githubusercontent.com"] as const;
export const BLOB_HOST_SUFFIX = ".public.blob.vercel-storage.com";

export function getApiBase(): string {
  return (process.env.TARO_APP_API_BASE ?? "").trim().replace(/\/+$/, "");
}

export function isAllowedImageHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if ((ALLOWED_IMAGE_HOSTS as readonly string[]).includes(host)) return true;
  return host.endsWith(BLOB_HOST_SUFFIX) && host.length > BLOB_HOST_SUFFIX.length;
}

export function resolveImageUrl(
  raw: string | null | undefined,
  apiBase: string = getApiBase(),
): string {
  const value = (raw ?? "").trim();
  if (value === "") return "";

  const base = apiBase.trim().replace(/\/+$/, "");

  if (value.startsWith("/")) {
    return base ? `${base}${value}` : value;
  }

  const match = /^(https?):\/\/([^/?#]+)/i.exec(value);
  if (match && match[1].toLowerCase() === "https") {
    const host = match[2].toLowerCase();
    if (isAllowedImageHost(host) && base) {
      return `${base}/api/v1/images?url=${encodeURIComponent(value)}`;
    }
  }

  return value;
}
