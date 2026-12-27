import Taro from "@tarojs/taro";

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

export async function request<T>(
  path: string,
  params?: Record<string, string | number | undefined>,
  baseUrl?: string,
): Promise<T> {
  const base = (baseUrl ?? process.env.TARO_APP_API_BASE ?? "")
    .trim()
    .replace(/\/+$/, "");
  const url = `${base}${path}${buildQuery(params)}`;

  try {
    const res = await Taro.request({ url, method: "GET", timeout: 10000 });
    if (res.statusCode >= 200 && res.statusCode < 300) {
      return res.data as T;
    }
    const data = res.data as { error?: unknown } | undefined;
    const message =
      data && typeof data === "object" && typeof data.error === "string"
        ? data.error
        : "请求失败";
    throw new ApiError(message, res.statusCode);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError("网络异常，请稍后重试", 0);
  }
}
