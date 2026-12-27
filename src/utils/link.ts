import { getApiBase } from "./image-url";

function slugFromPathname(pathname: string): string | null {
  const match = /^\/blog\/([^/]+)\/?$/.exec(pathname);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return null;
  }
}

export function extractInternalSlug(
  href: string,
  apiBase: string = getApiBase(),
): string | null {
  const value = href.trim();
  if (value === "") return null;

  if (value.startsWith("/")) {
    return slugFromPathname(value.split(/[?#]/)[0]);
  }

  const match = /^(https?):\/\/([^/?#]+)(\/[^?#]*)?([?#].*)?$/i.exec(value);
  if (!match) return null;

  const base = apiBase.trim().replace(/\/+$/, "");
  if (!base) return null;

  const baseMatch = /^(https?):\/\/([^/?#]+)/i.exec(base);
  if (!baseMatch) return null;

  const sameOrigin =
    baseMatch[1].toLowerCase() === match[1].toLowerCase() &&
    baseMatch[2].toLowerCase() === match[2].toLowerCase();
  if (!sameOrigin) return null;

  return slugFromPathname(match[3] ?? "/");
}
