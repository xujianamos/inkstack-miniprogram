import { beforeEach, describe, expect, it, vi } from "vitest";

const { taroRequest, taroUploadFile, getStoredToken } = vi.hoisted(() => ({
  taroRequest: vi.fn(),
  taroUploadFile: vi.fn(),
  getStoredToken: vi.fn(),
}));
vi.mock("@tarojs/taro", () => ({
  default: { request: taroRequest, uploadFile: taroUploadFile },
}));
vi.mock("@/utils/auth-storage", () => ({ getStoredToken }));

import { ApiError, request, requestJson, uploadFile } from "./request";

beforeEach(() => {
  vi.clearAllMocks();
  getStoredToken.mockReturnValue(null);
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

  it("adds the bearer token header when a token is stored", async () => {
    getStoredToken.mockReturnValue("tok-1");
    taroRequest.mockResolvedValue({ statusCode: 200, data: { data: { id: "u1" } } });
    await request("/api/v1/me", {}, "https://x");
    expect(taroRequest).toHaveBeenCalledWith({
      url: "https://x/api/v1/me",
      method: "GET",
      timeout: 10000,
      header: { Authorization: "Bearer tok-1" },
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

describe("requestJson", () => {
  it("sends PATCH with json body and auth header", async () => {
    getStoredToken.mockReturnValue("tok-1");
    taroRequest.mockResolvedValue({ statusCode: 200, data: { data: { id: "u1" } } });
    await expect(requestJson("PATCH", "/api/v1/me", { name: "新昵称" }, "https://x/")).resolves.toEqual({
      data: { id: "u1" },
    });
    expect(taroRequest).toHaveBeenCalledWith({
      url: "https://x/api/v1/me",
      method: "PATCH",
      data: { name: "新昵称" },
      timeout: 10000,
      header: { "Content-Type": "application/json", Authorization: "Bearer tok-1" },
    });
  });

  it("sends POST without auth header when logged out", async () => {
    taroRequest.mockResolvedValue({ statusCode: 200, data: { data: { token: "t" } } });
    await requestJson("POST", "/api/v1/auth/wechat/login", { code: "c1" }, "https://x");
    expect(taroRequest).toHaveBeenCalledWith({
      url: "https://x/api/v1/auth/wechat/login",
      method: "POST",
      data: { code: "c1" },
      timeout: 10000,
      header: { "Content-Type": "application/json" },
    });
  });

  it("sends DELETE requests for account deletion", async () => {
    getStoredToken.mockReturnValue("tok-1");
    taroRequest.mockResolvedValue({ statusCode: 200, data: { data: { deleted: true } } });
    await expect(requestJson("DELETE", "/api/v1/me", undefined, "https://x")).resolves.toEqual({
      data: { deleted: true },
    });
    expect(taroRequest).toHaveBeenCalledWith({
      url: "https://x/api/v1/me",
      method: "DELETE",
      data: undefined,
      timeout: 10000,
      header: { "Content-Type": "application/json", Authorization: "Bearer tok-1" },
    });
  });

  it("throws ApiError from the error body and wraps network failures", async () => {
    taroRequest.mockResolvedValue({ statusCode: 400, data: { error: "昵称不能为空" } });
    const bad = await requestJson("PATCH", "/api/v1/me", { name: "" }, "https://x").catch((e) => e);
    expect(bad).toBeInstanceOf(ApiError);
    expect(bad.message).toBe("昵称不能为空");
    expect(bad.status).toBe(400);

    taroRequest.mockRejectedValue(new Error("request:fail"));
    const net = await requestJson("POST", "/api/v1/me/phone", { code: "p" }, "https://x").catch((e) => e);
    expect(net).toBeInstanceOf(ApiError);
    expect(net.status).toBe(0);
  });
});

describe("uploadFile", () => {
  it("uploads the file with auth header and parses the json body", async () => {
    getStoredToken.mockReturnValue("tok-1");
    taroUploadFile.mockResolvedValue({
      statusCode: 200,
      data: JSON.stringify({ data: { id: "u1", image: "https://x/a.png" } }),
    });
    await expect(uploadFile("/api/v1/me/avatar", "/tmp/a.png", "https://x")).resolves.toEqual({
      data: { id: "u1", image: "https://x/a.png" },
    });
    expect(taroUploadFile).toHaveBeenCalledWith({
      url: "https://x/api/v1/me/avatar",
      filePath: "/tmp/a.png",
      name: "file",
      header: { Authorization: "Bearer tok-1" },
    });
  });

  it("throws ApiError from non-2xx json errors and non-json bodies", async () => {
    getStoredToken.mockReturnValue(null);
    taroUploadFile.mockResolvedValue({ statusCode: 401, data: JSON.stringify({ error: "请先登录" }) });
    const unauthorized = await uploadFile("/api/v1/me/avatar", "/tmp/a.png", "https://x").catch((e) => e);
    expect(unauthorized).toBeInstanceOf(ApiError);
    expect(unauthorized.message).toBe("请先登录");
    expect(unauthorized.status).toBe(401);

    taroUploadFile.mockResolvedValue({ statusCode: 500, data: "<html>oops</html>" });
    const html = await uploadFile("/api/v1/me/avatar", "/tmp/a.png", "https://x").catch((e) => e);
    expect(html.message).toBe("请求失败");
    expect(html.status).toBe(500);
  });

  it("wraps rejected uploads as network errors", async () => {
    taroUploadFile.mockRejectedValue(new Error("uploadFile:fail"));
    const error = await uploadFile("/api/v1/me/avatar", "/tmp/a.png", "https://x").catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.message).toBe("网络异常，请稍后重试");
    expect(error.status).toBe(0);
  });
});
