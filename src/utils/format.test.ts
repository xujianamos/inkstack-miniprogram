import { describe, expect, it } from "vitest";
import { maskPhone } from "./format";

describe("maskPhone", () => {
  it("masks the middle digits of a phone number", () => {
    expect(maskPhone("13812345678")).toBe("138****5678");
  });

  it("leaves short or empty values untouched", () => {
    expect(maskPhone("12345")).toBe("12345");
    expect(maskPhone("")).toBe("");
  });
});
