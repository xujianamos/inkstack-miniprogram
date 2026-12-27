import Taro from "@tarojs/taro";

export const AUTH_TOKEN_KEY = "inkstack_token";

export function getStoredToken(): string | null {
  const value = Taro.getStorageSync(AUTH_TOKEN_KEY);
  return typeof value === "string" && value !== "" ? value : null;
}

export function setStoredToken(token: string): void {
  Taro.setStorageSync(AUTH_TOKEN_KEY, token);
}

export function clearStoredToken(): void {
  Taro.removeStorageSync(AUTH_TOKEN_KEY);
}
