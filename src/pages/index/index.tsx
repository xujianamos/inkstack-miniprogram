import { useEffect, useState } from "react";
import { Input, Text, View } from "@tarojs/components";
import Taro from "@tarojs/taro";
import PostCard from "@/components/PostCard";
import { usePostList } from "@/hooks/usePostList";
import { fetchSite } from "@/services/api";
import "./index.scss";

export default function Index() {
  const { items, pagination, loading, initialLoading, error, refresh, loadMore, retry } =
    usePostList();
  const [keyword, setKeyword] = useState("");

  useEffect(() => {
    fetchSite()
      .then((site) => {
        if (site.siteTitle) {
          Taro.setNavigationBarTitle({ title: site.siteTitle });
        }
      })
      .catch(() => {});
  }, []);

  Taro.usePullDownRefresh(async () => {
    await refresh();
    Taro.stopPullDownRefresh();
  });

  Taro.useReachBottom(loadMore);

  const submitSearch = () => {
    const q = keyword.trim();
    if (!q) return;
    Taro.navigateTo({ url: `/pages/posts/index?search=${encodeURIComponent(q)}` });
  };

  return (
    <View className="home-page">
      <View className="home-search">
        <Input
          className="home-search-input"
          value={keyword}
          placeholder="搜索文章"
          confirmType="search"
          onInput={(e) => setKeyword(e.detail.value)}
          onConfirm={submitSearch}
        />
        <Text className="home-search-btn" onClick={submitSearch}>
          搜索
        </Text>
      </View>

      {initialLoading ? <View className="home-state">加载中...</View> : null}

      {!initialLoading && error && items.length === 0 ? (
        <View className="home-state">
          <Text className="home-state-text">{error}</Text>
          <Text className="home-retry" onClick={retry}>
            重试
          </Text>
        </View>
      ) : null}

      {!initialLoading && !error && items.length === 0 ? (
        <View className="home-state">暂无文章</View>
      ) : null}

      <View className="home-list">
        {items.map((post) => (
          <PostCard key={post.id} post={post} />
        ))}
      </View>

      {items.length > 0 ? (
        <View className="home-footer">
          {error ? (
            <Text className="home-retry" onClick={retry}>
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
