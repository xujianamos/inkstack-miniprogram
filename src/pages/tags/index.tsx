import { useCallback, useEffect, useState } from "react";
import { Text, View } from "@tarojs/components";
import Taro from "@tarojs/taro";
import { fetchTags } from "@/services/api";
import { ApiError } from "@/services/request";
import type { ApiTagWithCount } from "@/types/api";
import "./index.scss";

export default function TagsPage() {
  const [tags, setTags] = useState<ApiTagWithCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setTags(await fetchTags());
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "加载失败，请稍后重试");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const goTag = (slug: string) => {
    Taro.navigateTo({ url: `/pages/posts/index?tag=${encodeURIComponent(slug)}` });
  };

  return (
    <View className="tags-page">
      {loading ? <View className="tags-state">加载中...</View> : null}

      {!loading && error ? (
        <View className="tags-state">
          <Text className="tags-state-text">{error}</Text>
          <Text className="tags-retry" onClick={() => void load()}>
            重试
          </Text>
        </View>
      ) : null}

      {!loading && !error && tags.length === 0 ? (
        <View className="tags-state">暂无标签</View>
      ) : null}

      {!loading && !error && tags.length > 0 ? (
        <View className="tags-list">
          {tags.map((tag) => (
            <View key={tag.id} className="tags-item" onClick={() => goTag(tag.slug)}>
              <View className="tags-dot" style={{ backgroundColor: tag.color }} />
              <View className="tags-info">
                <Text className="tags-name">{tag.name}</Text>
                {tag.description ? <Text className="tags-desc">{tag.description}</Text> : null}
              </View>
              <Text className="tags-count">{tag.postCount} 篇文章</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}
