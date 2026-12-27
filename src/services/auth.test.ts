import { beforeEach, describe, expect, it, vi } from "vitest";

const { request, requestJson, uploadFile } = vi.hoisted(() => ({
  request: vi.fn(),
  requestJson: vi.fn(),
  uploadFile: vi.fn(),
}));
vi.mock("./request", () => ({
  request,
  requestJson,
  uploadFile,
  ApiError: class ApiError extends Error {
    status: number;
    constructor(message: string, status: number) {
      super(message);
      this.status = status;
    }
  },
}));

import { ApiError } from "./request";
import {
  bindMyPhone,
  deleteMyAccount,
  fetchMe,
  loginWithWechatCode,
  updateMyName,
  uploadMyAvatar,
} from "./auth";

const USER = { id: "u1", name: "微信用户", image: null, phone: null, role: "USER" };

beforeEach(() => {
  vi.clearAllMocks();
});

describe("auth service", () => {
  it("logs in with the wechat code and returns token + user", async () => {
    requestJson.mockResolvedValue({ data: { token: "t1", user: USER, isNew: true } });
    await expect(loginWithWechatCode("code-1", "https://x")).resolves.toEqual({
      token: "t1",
      user: USER,
      isNew: true,
    });
    expect(requestJson).toHaveBeenCalledWith(
      "POST",
      "/api/v1/auth/wechat/login",
      { code: "code-1" },
      "https://x",
    );
  });

  it("rejects malformed login payloads", async () => {
    requestJson.mockResolvedValue({ data: { user: USER } });
    const error = await loginWithWechatCode("code-1", "https://x").catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.message).toBe("数据格式异常，请稍后重试");
    expect(error.status).toBe(502);
  });

  it("fetches the current user", async () => {
    request.mockResolvedValue({ data: USER });
    await expect(fetchMe("https://x")).resolves.toEqual(USER);
    expect(request).toHaveBeenCalledWith("/api/v1/me", {}, "https://x");

    request.mockResolvedValue({ data: null });
    const error = await fetchMe("https://x").catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
  });

  it("updates name, uploads avatar and binds phone", async () => {
    requestJson.mockResolvedValueOnce({ data: { ...USER, name: "昵称" } });
    await expect(updateMyName("昵称", "https://x")).resolves.toEqual({ ...USER, name: "昵称" });
    expect(requestJson).toHaveBeenLastCalledWith("PATCH", "/api/v1/me", { name: "昵称" }, "https://x");

    uploadFile.mockResolvedValueOnce({ data: { ...USER, image: "https://x/a.png" } });
    await expect(uploadMyAvatar("/tmp/a.png", "https://x")).resolves.toEqual({
      ...USER,
      image: "https://x/a.png",
    });
    expect(uploadFile).toHaveBeenLastCalledWith("/api/v1/me/avatar", "/tmp/a.png", "https://x");

    requestJson.mockResolvedValueOnce({ data: { ...USER, phone: "13812345678" } });
    await expect(bindMyPhone("p-code", "https://x")).resolves.toEqual({
      ...USER,
      phone: "13812345678",
    });
    expect(requestJson).toHaveBeenLastCalledWith("POST", "/api/v1/me/phone", { code: "p-code" }, "https://x");
  });

  it("deletes the account and rejects unexpected payloads", async () => {
    requestJson.mockResolvedValue({ data: { deleted: true } });
    await expect(deleteMyAccount("https://x")).resolves.toBeUndefined();
    expect(requestJson).toHaveBeenCalledWith("DELETE", "/api/v1/me", undefined, "https://x");

    requestJson.mockResolvedValue({ data: { deleted: false } });
    const error = await deleteMyAccount("https://x").catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.message).toBe("数据格式异常，请稍后重试");
  });
});
