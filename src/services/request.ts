import Taro from "@tarojs/taro";
import { getStoredToken } from "@/utils/auth-storage";

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function buildQuery(params?: Record<string, string | number | undefined>): string {
  if (!params) return "";
  const parts: string[] = [];
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "") continue;
    parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  }
  return parts.length > 0 ? `?${parts.join("&")}` : "";
}

function getBaseUrl(baseUrl?: string): string {
  return (baseUrl ?? process.env.TARO_APP_API_BASE ?? "")
    .trim()
    .replace(/\/+$/, "");
}

function authHeader(): Record<string, string> | undefined {
  const token = getStoredToken();
  return token ? { Authorization: `Bearer ${token}` } : undefined;
}

function toApiError(statusCode: number, data: unknown): ApiError {
  const body = data as { error?: unknown } | undefined;
  const message =
    body &&
    typeof body === "object" &&
    typeof body.error === "string" &&
    body.error.trim() !== ""
      ? body.error
      : "请求失败";
  return new ApiError(message, statusCode);
}

export async function request<T>(
  path: string,
  params?: Record<string, string | number | undefined>,
  baseUrl?: string,
): Promise<T> {
  const url = `${getBaseUrl(baseUrl)}${path}${buildQuery(params)}`;
  const header = authHeader();

  try {
    const res = await Taro.request({
      url,
      method: "GET",
      timeout: 10000,
      ...(header ? { header } : {}),
    });
    if (res.statusCode >= 200 && res.statusCode < 300) {
      return res.data as T;
    }
    throw toApiError(res.statusCode, res.data);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError("网络异常，请稍后重试", 0);
  }
}

export async function requestJson<T>(
  method: "POST" | "PATCH" | "DELETE",
  path: string,
  body?: unknown,
  baseUrl?: string,
): Promise<T> {
  const url = `${getBaseUrl(baseUrl)}${path}`;
  const header: Record<string, string> = { "Content-Type": "application/json" };
  const auth = authHeader();
  if (auth) header.Authorization = auth.Authorization;

  try {
    const res = await Taro.request({
      url,
      method,
      data: body,
      timeout: 10000,
      header,
    });
    if (res.statusCode >= 200 && res.statusCode < 300) {
      return res.data as T;
    }
    throw toApiError(res.statusCode, res.data);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError("网络异常，请稍后重试", 0);
  }
}

export async function uploadFile<T>(
  path: string,
  filePath: string,
  baseUrl?: string,
): Promise<T> {
  const url = `${getBaseUrl(baseUrl)}${path}`;
  const header: Record<string, string> = {};
  const auth = authHeader();
  if (auth) header.Authorization = auth.Authorization;

  try {
    const res = await Taro.uploadFile({ url, filePath, name: "file", header });
    let parsed: unknown;
    try {
      parsed = JSON.parse(res.data as string);
    } catch {
      parsed = undefined;
    }

    if (res.statusCode >= 200 && res.statusCode < 300) {
      if (parsed === undefined) {
        throw new ApiError("数据格式异常，请稍后重试", res.statusCode);
      }
      return parsed as T;
    }
    throw toApiError(res.statusCode, parsed);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError("网络异常，请稍后重试", 0);
  }
}
