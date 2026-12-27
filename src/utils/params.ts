/**
 * 解码页面路由参数（微信 onLoad 传入的 query 值可能是 URL 编码的）。
 * 对已解码的值与包含字面量 % 的值安全：解码失败时原样返回。
 */
export function decodeParam(value: string | undefined | null): string | undefined {
  if (value === undefined || value === null) return undefined;
  const raw = value.trim();
  if (raw === "") return undefined;
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}
