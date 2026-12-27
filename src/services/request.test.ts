import { beforeEach, describe, expect, it, vi } from "vitest";

const { taroRequest } = vi.hoisted(() => ({ taroRequest: vi.fn() }));
vi.mock("@tarojs/taro", () => ({ default: { request: taroRequest } }));

import { ApiError, request } from "./request";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("request", () => {
  it("builds the url with encoded query params and skips empty values", async () => {
    taroRequest.mockResolvedValue({ statusCode: 200, data: { data: { ok: true } } });
    await expect(
      request("/api/v1/posts", { page: 1, tag: "nextjs", search: "缓存", empty: "" }, "https://blog.example.com/"),
    ).resolves.toEqual({ data: { ok: true } });
    expect(taroRequest).toHaveBeenCalledWith({
      url: `https://blog.example.com/api/v1/posts?page=1&tag=nextjs&search=${encodeURIComponent("缓存")}`,
      method: "GET",
      timeout: 10000,
    });
  });

  it("throws ApiError with the server error message and status", async () => {
    taroRequest.mockResolvedValue({ statusCode: 404, data: { error: "文章不存在" } });
    const error = await request("/api/v1/posts/x", undefined, "https://blog.example.com").catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.message).toBe("文章不存在");
    expect(error.status).toBe(404);
  });

  it("falls back to a generic message for empty or non-object error bodies", async () => {
    taroRequest.mockResolvedValue({ statusCode: 500, data: undefined });
    const error = await request("/api/v1/posts", undefined, "https://blog.example.com").catch((e) => e);
    expect(error.message).toBe("请求失败");
    expect(error.status).toBe(500);
  });

  it("wraps network failures with status 0", async () => {
    taroRequest.mockRejectedValue(new Error("request:fail timeout"));
    const error = await request("/api/v1/posts", undefined, "https://blog.example.com").catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.message).toBe("网络异常，请稍后重试");
    expect(error.status).toBe(0);
  });
});
