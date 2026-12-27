import { beforeEach, describe, expect, it, vi } from "vitest";

const storage = vi.hoisted(() => new Map<string, unknown>());
vi.mock("@tarojs/taro", () => ({
  default: {
    getStorageSync: (key: string) => (storage.has(key) ? storage.get(key) : ""),
    setStorageSync: (key: string, value: unknown) => {
      storage.set(key, value);
    },
    removeStorageSync: (key: string) => {
      storage.delete(key);
    },
  },
}));

import {
  AUTH_TOKEN_KEY,
  clearStoredToken,
  getStoredToken,
  setStoredToken,
} from "./auth-storage";

beforeEach(() => {
  storage.clear();
});

describe("auth storage", () => {
  it("stores, reads and clears the token", () => {
    expect(getStoredToken()).toBeNull();
    setStoredToken("tok-123");
    expect(getStoredToken()).toBe("tok-123");
    expect(storage.get(AUTH_TOKEN_KEY)).toBe("tok-123");
    clearStoredToken();
    expect(getStoredToken()).toBeNull();
  });

  it("returns null for empty or non-string stored values", () => {
    storage.set(AUTH_TOKEN_KEY, 123);
    expect(getStoredToken()).toBeNull();
    storage.set(AUTH_TOKEN_KEY, "");
    expect(getStoredToken()).toBeNull();
  });
});
