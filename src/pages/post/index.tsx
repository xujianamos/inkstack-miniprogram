import { useCallback, useEffect, useState } from "react";
import { Image, Text, View } from "@tarojs/components";
import Taro, { useRouter } from "@tarojs/taro";
import MarkdownView from "@/components/MarkdownView";
import { fetchPost } from "@/services/api";
import { ApiError } from "@/services/request";
import type { ApiPostDetail } from "@/types/api";
import { formatDate } from "@/utils/format";
import { resolveImageUrl } from "@/utils/image-url";
import { decodeParam } from "@/utils/params";
import "./index.scss";

export default function PostPage() {
  const { slug: rawSlug } = useRouter().params;
  const slug = decodeParam(rawSlug) ?? "";
  const [post, setPost] = useState<ApiPostDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!slug) {
      setLoading(false);
      setNotFound(true);
      return;
    }
    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      setPost(await fetchPost(slug));
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) {
        setNotFound(true);
      } else {
        setError(e instanceof ApiError ? e.message : "加载失败，请稍后重试");
      }
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void load();
  }, [load]);

  Taro.useShareAppMessage(() => ({
    title: post?.title ?? "墨栈博客",
    path: `/pages/post/index?slug=${encodeURIComponent(slug)}`,
  }));

  const avatar = post ? resolveImageUrl(post.author.image) : "";
  const cover = post ? resolveImageUrl(post.coverImage) : "";

  const goTag = (tagSlug: string) => {
    Taro.navigateTo({ url: `/pages/posts/index?tag=${encodeURIComponent(tagSlug)}` });
  };

  return (
    <View className="post-page">
      {loading ? <View className="post-state">加载中...</View> : null}

      {!loading && notFound ? <View className="post-state">文章不存在</View> : null}

      {!loading && !notFound && error ? (
        <View className="post-state">
          <Text className="post-state-text">{error}</Text>
          <Text className="post-retry" onClick={() => void load()}>
            重试
          </Text>
        </View>
      ) : null}

      {!loading && post ? (
        <View className="post-article">
          <Text className="post-title">{post.title}</Text>

          <View className="post-meta">
            <Text>{formatDate(post.publishedAt ?? post.createdAt)}</Text>
            {post.readingTime ? (
              <Text className="post-meta-item">{post.readingTime} 分钟阅读</Text>
            ) : null}
            <Text className="post-meta-item">浏览 {post.viewCount}</Text>
          </View>

          <View className="post-author">
            {avatar ? (
              <Image className="post-author-avatar" src={avatar} mode="aspectFill" />
            ) : null}
            <Text className="post-author-name">{post.author.name ?? ""}</Text>
          </View>

          {cover ? <Image className="post-cover" src={cover} mode="widthFix" /> : null}

          <MarkdownView content={post.content} />

          {post.tags.length > 0 ? (
            <View className="post-tags">
              {post.tags.map((tag) => (
                <Text
                  key={tag.id}
                  className="post-tag"
                  style={{ color: tag.color, borderColor: tag.color }}
                  onClick={() => goTag(tag.slug)}
                >
                  {tag.name}
                </Text>
              ))}
            </View>
          ) : null}

          {post.author.bio ? (
            <View className="post-bio">
              <Text className="post-bio-title">关于作者</Text>
              <Text className="post-bio-text">{post.author.bio}</Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
