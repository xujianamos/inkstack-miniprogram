import { describe, expect, it } from "vitest";
import { isAllowedImageHost, resolveImageUrl } from "./image-url";

const BASE = "https://blog.example.com";

describe("isAllowedImageHost", () => {
  it("allows github avatars and vercel blob subdomains", () => {
    expect(isAllowedImageHost("avatars.githubusercontent.com")).toBe(true);
    expect(isAllowedImageHost("abc123.public.blob.vercel-storage.com")).toBe(true);
    expect(isAllowedImageHost("AVATARS.GITHUBUSERCONTENT.COM")).toBe(true);
  });

  it.each([
    "public.blob.vercel-storage.com",
    "evilpublic.blob.vercel-storage.com",
    "blob.vercel-storage.com.evil.com",
    "github.com",
    "127.0.0.1",
    "localhost",
  ])("rejects %s", (host) => {
    expect(isAllowedImageHost(host)).toBe(false);
  });
});

describe("resolveImageUrl", () => {
  it("returns empty string for empty input", () => {
    expect(resolveImageUrl(null, BASE)).toBe("");
    expect(resolveImageUrl("  ", BASE)).toBe("");
  });

  it("prefixes relative paths without double slashes", () => {
    expect(resolveImageUrl("/images/a.svg", "https://blog.example.com/")).toBe(
      "https://blog.example.com/images/a.svg",
    );
  });

  it("rewrites allowlisted hosts to the api proxy", () => {
    const cover = "https://abc.public.blob.vercel-storage.com/a.png";
    expect(resolveImageUrl(cover, BASE)).toBe(`${BASE}/api/v1/images?url=${encodeURIComponent(cover)}`);
    const avatar = "https://avatars.githubusercontent.com/u/1?v=4";
    expect(resolveImageUrl(avatar, BASE)).toBe(`${BASE}/api/v1/images?url=${encodeURIComponent(avatar)}`);
  });

  it("leaves other external urls unchanged", () => {
    expect(resolveImageUrl("https://cdn.example.net/a.png", BASE)).toBe("https://cdn.example.net/a.png");
  });

  it("does not rewrite when api base is empty", () => {
    const cover = "https://abc.public.blob.vercel-storage.com/a.png";
    expect(resolveImageUrl(cover, "")).toBe(cover);
    expect(resolveImageUrl("/images/a.svg", "")).toBe("/images/a.svg");
  });
});
