import { useEffect } from "react";
import { Text, View } from "@tarojs/components";
import Taro, { useRouter } from "@tarojs/taro";
import PostCard from "@/components/PostCard";
import { usePostList } from "@/hooks/usePostList";
import { decodeParam } from "@/utils/params";
import "./index.scss";

export default function PostsPage() {
  const { tag, search } = useRouter().params;
  const normalizedTag = decodeParam(tag);
  const normalizedSearch = decodeParam(search);

  const { items, pagination, loading, initialLoading, error, refresh, loadMore, retry } =
    usePostList({ tag: normalizedTag, search: normalizedSearch });

  useEffect(() => {
    let title = "文章列表";
    if (normalizedSearch) {
      title = `搜索：${normalizedSearch}`;
    } else if (normalizedTag) {
      title = `标签：${normalizedTag}`;
    }
    Taro.setNavigationBarTitle({ title });
  }, [normalizedTag, normalizedSearch]);

  Taro.usePullDownRefresh(async () => {
    await refresh();
    Taro.stopPullDownRefresh();
  });

  Taro.useReachBottom(loadMore);

  return (
    <View className="posts-page">
      {initialLoading ? <View className="posts-state">加载中...</View> : null}

      {!initialLoading && error && items.length === 0 ? (
        <View className="posts-state">
          <Text className="posts-state-text">{error}</Text>
          <Text className="posts-retry" onClick={retry}>
            重试
          </Text>
        </View>
      ) : null}

      {!initialLoading && !error && items.length === 0 ? (
        <View className="posts-state">
          {normalizedSearch ? "没有找到相关文章" : "该标签下暂无文章"}
        </View>
      ) : null}

      <View className="posts-list">
        {items.map((post) => (
          <PostCard key={post.id} post={post} />
        ))}
      </View>

      {items.length > 0 ? (
        <View className="posts-footer">
          {error ? (
            <Text className="posts-retry" onClick={retry}>
              加载失败，点击重试
            </Text>
          ) : loading ? (
            <Text>加载中...</Text>
          ) : pagination && pagination.page >= pagination.totalPages ? (
            <Text>没有更多了</Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
