import { useCallback, useEffect, useState } from "react";
import { Button, Image, Input, Text, View } from "@tarojs/components";
import Taro from "@tarojs/taro";
import { ApiError } from "@/services/request";
import {
  bindMyPhone,
  deleteMyAccount,
  fetchMe,
  loginWithWechatCode,
  updateMyName,
  uploadMyAvatar,
} from "@/services/auth";
import type { ApiUser } from "@/types/api";
import { clearStoredToken, getStoredToken, setStoredToken } from "@/utils/auth-storage";
import { maskPhone } from "@/utils/format";
import { resolveImageUrl } from "@/utils/image-url";
import "./index.scss";

type AvatarEvent = { detail?: { avatarUrl?: string } };
type PhoneEvent = { detail?: { code?: string } };

export default function MinePage() {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nameInput, setNameInput] = useState("");
  const [busy, setBusy] = useState(false);

  const handleAuthFailure = useCallback((e: unknown): boolean => {
    if (e instanceof ApiError && e.status === 401) {
      clearStoredToken();
      setUser(null);
      setNameInput("");
      Taro.showToast({ title: "登录已失效，请重新登录", icon: "none" });
      return true;
    }
    return false;
  }, []);

  const showError = useCallback((e: unknown, fallback: string) => {
    Taro.showToast({
      title: e instanceof ApiError ? e.message : fallback,
      icon: "none",
    });
  }, []);

  const loadMe = useCallback(async () => {
    if (!getStoredToken()) {
      setUser(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const me = await fetchMe();
      setUser(me);
      setNameInput(me.name ?? "");
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        clearStoredToken();
        setUser(null);
      } else {
        setError(e instanceof ApiError ? e.message : "加载失败，请稍后重试");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMe();
  }, [loadMe]);

  const handleLogin = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const loginRes = await Taro.login();
      const code = loginRes.code;
      if (!code) {
        Taro.showToast({ title: "获取登录凭证失败", icon: "none" });
        return;
      }
      const result = await loginWithWechatCode(code);
      setStoredToken(result.token);
      setUser(result.user);
      setNameInput(result.user.name ?? "");
      Taro.showToast({ title: "登录成功", icon: "none" });
    } catch (e) {
      if (!handleAuthFailure(e)) showError(e, "登录失败，请稍后重试");
    } finally {
      setBusy(false);
    }
  };

  const handleChooseAvatar = async (e: AvatarEvent) => {
    const avatarUrl = e.detail?.avatarUrl;
    if (!avatarUrl || busy) return;
    setBusy(true);
    try {
      const updated = await uploadMyAvatar(avatarUrl);
      setUser(updated);
      Taro.showToast({ title: "头像已更新", icon: "none" });
    } catch (err) {
      if (!handleAuthFailure(err)) showError(err, "头像上传失败，请稍后重试");
    } finally {
      setBusy(false);
    }
  };

  const handleSaveName = async () => {
    const name = nameInput.trim();
    if (!name) {
      Taro.showToast({ title: "请输入昵称", icon: "none" });
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      const updated = await updateMyName(name);
      setUser(updated);
      setNameInput(updated.name ?? "");
      Taro.showToast({ title: "昵称已保存", icon: "none" });
    } catch (err) {
      if (!handleAuthFailure(err)) showError(err, "保存失败，请稍后重试");
    } finally {
      setBusy(false);
    }
  };

  const handleGetPhoneNumber = async (e: PhoneEvent) => {
    const code = e.detail?.code;
    if (!code) {
      Taro.showToast({ title: "已取消授权", icon: "none" });
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      const updated = await bindMyPhone(code);
      setUser(updated);
      Taro.showToast({ title: "手机号已绑定", icon: "none" });
    } catch (err) {
      if (!handleAuthFailure(err)) showError(err, "绑定失败，请稍后重试");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await Taro.showModal({
        title: "注销账号",
        content: "注销后账号资料与登录信息将被删除，且无法恢复，确定继续吗？",
        confirmText: "确认注销",
        confirmColor: "#ef4444",
      });
      if (!res.confirm) return;
      await deleteMyAccount();
      clearStoredToken();
      setUser(null);
      setNameInput("");
      setError(null);
      Taro.showToast({ title: "账号已注销", icon: "none" });
    } catch (err) {
      if (!handleAuthFailure(err)) showError(err, "注销失败，请稍后重试");
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = () => {
    clearStoredToken();
    setUser(null);
    setNameInput("");
    setError(null);
    Taro.showToast({ title: "已退出登录", icon: "none" });
  };

  const avatar = user ? resolveImageUrl(user.image) : "";

  return (
    <View className="mine-page">
      {loading ? <View className="mine-state">加载中...</View> : null}

      {!loading && !user && error ? (
        <View className="mine-state">
          <Text className="mine-state-text">{error}</Text>
          <Text className="mine-retry" onClick={() => void loadMe()}>
            重试
          </Text>
        </View>
      ) : null}

      {!loading && !user && !error ? (
        <View className="mine-login-card">
          <Text className="mine-login-title">登录墨栈博客</Text>
          <Text className="mine-login-desc">
            登录后可保存昵称、头像与手机号，后续评论、点赞、收藏会用到该账号。
          </Text>
          <Button className="mine-login-btn" onClick={handleLogin}>
            微信登录
          </Button>
        </View>
      ) : null}

      {!loading && user ? (
        <View className="mine-profile">
          <View className="mine-avatar-section">
            {avatar ? (
              <Image className="mine-avatar" src={avatar} mode="aspectFill" />
            ) : (
              <View className="mine-avatar mine-avatar-placeholder">
                <Text>微</Text>
              </View>
            )}
            <Button
              className="mine-avatar-btn"
              openType="chooseAvatar"
              onChooseAvatar={(e) => void handleChooseAvatar(e as unknown as AvatarEvent)}
            >
              更换头像
            </Button>
          </View>

          <View className="mine-section">
            <Text className="mine-label">昵称</Text>
            <Text className="mine-value">{user.name ?? "未设置昵称"}</Text>
            <View className="mine-row">
              <Input
                className="mine-input"
                type="nickname"
                value={nameInput}
                placeholder="点击获取或输入昵称"
                onInput={(e) => setNameInput(e.detail.value)}
              />
              <Button className="mine-btn" onClick={handleSaveName}>
                保存昵称
              </Button>
            </View>
          </View>

          <View className="mine-section">
            <Text className="mine-label">手机号</Text>
            {user.phone ? (
              <Text className="mine-phone">{maskPhone(user.phone)}</Text>
            ) : (
              <Button
                className="mine-btn"
                openType="getPhoneNumber"
                onGetPhoneNumber={(e) =>
                  void handleGetPhoneNumber(e as unknown as PhoneEvent)
                }
              >
                授权手机号
              </Button>
            )}
          </View>

          <Button className="mine-logout-btn" onClick={handleLogout}>
            退出登录
          </Button>
          <Button className="mine-delete-btn" onClick={handleDeleteAccount}>
            注销账号
          </Button>
        </View>
      ) : null}
    </View>
  );
}
