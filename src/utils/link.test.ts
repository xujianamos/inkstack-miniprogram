import { describe, expect, it } from "vitest";
import { extractInternalSlug } from "./link";

const BASE = "https://blog.example.com";

describe("extractInternalSlug", () => {
  it("recognizes relative blog links", () => {
    expect(extractInternalSlug("/blog/hello-world", BASE)).toBe("hello-world");
    expect(extractInternalSlug("/blog/hello-world?from=list#top", BASE)).toBe("hello-world");
  });

  it("recognizes same-origin absolute blog links", () => {
    expect(extractInternalSlug("https://blog.example.com/blog/hello", BASE)).toBe("hello");
  });

  it.each([
    "https://github.com/x/blog/hello",
    "https://blog.example.com.evil.com/blog/hello",
    "/tags/nextjs",
    "/blog/",
    "mailto:a@b.com",
    "",
  ])("rejects %j", (href) => {
    expect(extractInternalSlug(href, BASE)).toBeNull();
  });

  it("rejects absolute links when api base is unknown", () => {
    expect(extractInternalSlug("https://blog.example.com/blog/hello", "")).toBeNull();
  });
});
