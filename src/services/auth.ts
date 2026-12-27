import { ApiError, request, requestJson, uploadFile } from "./request";
import type { ApiLoginResult, ApiUser } from "@/types/api";

function malformed(): ApiError {
  return new ApiError("数据格式异常，请稍后重试", 502);
}

function ensureUser(data: unknown): ApiUser {
  if (!data || typeof data !== "object" || typeof (data as { id?: unknown }).id !== "string") {
    throw malformed();
  }
  return data as ApiUser;
}

export async function loginWithWechatCode(
  code: string,
  baseUrl?: string,
): Promise<ApiLoginResult> {
  const body = await requestJson<{ data: ApiLoginResult }>(
    "POST",
    "/api/v1/auth/wechat/login",
    { code },
    baseUrl,
  );
  const data = body?.data;
  if (!data || typeof data.token !== "string" || !data.user || typeof data.user.id !== "string") {
    throw malformed();
  }
  return data;
}

export async function fetchMe(baseUrl?: string): Promise<ApiUser> {
  const body = await request<{ data: ApiUser }>("/api/v1/me", {}, baseUrl);
  return ensureUser(body?.data);
}

export async function updateMyName(name: string, baseUrl?: string): Promise<ApiUser> {
  const body = await requestJson<{ data: ApiUser }>("PATCH", "/api/v1/me", { name }, baseUrl);
  return ensureUser(body?.data);
}

export async function uploadMyAvatar(filePath: string, baseUrl?: string): Promise<ApiUser> {
  const body = await uploadFile<{ data: ApiUser }>("/api/v1/me/avatar", filePath, baseUrl);
  return ensureUser(body?.data);
}

export async function bindMyPhone(code: string, baseUrl?: string): Promise<ApiUser> {
  const body = await requestJson<{ data: ApiUser }>("POST", "/api/v1/me/phone", { code }, baseUrl);
  return ensureUser(body?.data);
}

export async function deleteMyAccount(baseUrl?: string): Promise<void> {
  const body = await requestJson<{ data: { deleted: boolean } }>(
    "DELETE",
    "/api/v1/me",
    undefined,
    baseUrl,
  );
  if (!body?.data || body.data.deleted !== true) {
    throw malformed();
  }
}
