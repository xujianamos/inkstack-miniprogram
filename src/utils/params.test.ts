import { describe, expect, it } from "vitest";
import { decodeParam } from "./params";

describe("decodeParam", () => {
  it("decodes URI-encoded router params", () => {
    expect(decodeParam("%E7%BC%93%E5%AD%98")).toBe("缓存");
    expect(decodeParam("hello%20world")).toBe("hello world");
  });

  it("is safe for already-decoded values and literal percent signs", () => {
    expect(decodeParam("缓存")).toBe("缓存");
    expect(decodeParam("100%25")).toBe("100%");
    expect(decodeParam("100%")).toBe("100%");
  });

  it("returns undefined for empty or missing values and trims", () => {
    expect(decodeParam(undefined)).toBeUndefined();
    expect(decodeParam("   ")).toBeUndefined();
    expect(decodeParam("  hello%20world  ")).toBe("hello world");
  });
});
