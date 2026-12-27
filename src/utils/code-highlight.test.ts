import { describe, expect, it } from "vitest";
import { highlightCode } from "./code-highlight";

describe("highlightCode", () => {
  it("returns classed segments for a known language", () => {
    const segments = highlightCode("const a = 1;", "ts");
    expect(segments.map((s) => s.text).join("")).toBe("const a = 1;");
    expect(segments.some((s) => s.className.includes("hljs-keyword"))).toBe(true);
  });

  it("decodes html entities back to plain text", () => {
    const code = "const s = '<div>';";
    const segments = highlightCode(code, "ts");
    expect(segments.map((s) => s.text).join("")).toBe(code);
    expect(segments.some((s) => s.text.includes("<div>"))).toBe(true);
  });

  it("falls back to a single plain segment for unknown or empty languages", () => {
    expect(highlightCode("a < b & c", "unknownlang")).toEqual([
      { text: "a < b & c", className: "" },
    ]);
    expect(highlightCode("plain", "")).toEqual([{ text: "plain", className: "" }]);
  });
});
