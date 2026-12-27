import { Image, Text, View } from "@tarojs/components";
import Taro from "@tarojs/taro";
import type { ApiPostListItem } from "@/types/api";
import { formatDate } from "@/utils/format";
import { resolveImageUrl } from "@/utils/image-url";
import "./index.scss";

export default function PostCard({ post }: { post: ApiPostListItem }) {
  const cover = resolveImageUrl(post.coverImage);
  const avatar = resolveImageUrl(post.author.image);

  const goDetail = () => {
    Taro.navigateTo({ url: `/pages/post/index?slug=${encodeURIComponent(post.slug)}` });
  };

  return (
    <View className="post-card" onClick={goDetail}>
      {cover ? <Image className="post-card-cover" src={cover} mode="aspectFill" lazyLoad /> : null}
      <View className="post-card-body">
        <Text className="post-card-title">{post.title}</Text>
        {post.excerpt ? <Text className="post-card-excerpt">{post.excerpt}</Text> : null}
        <View className="post-card-meta">
          <Text className="post-card-date">{formatDate(post.publishedAt ?? post.createdAt)}</Text>
          {post.readingTime ? (
            <Text className="post-card-meta-item">· {post.readingTime} 分钟阅读</Text>
          ) : null}
          <Text className="post-card-meta-item">浏览 {post.viewCount}</Text>
        </View>
        {post.tags.length > 0 ? (
          <View className="post-card-tags">
            {post.tags.slice(0, 3).map((tag) => (
              <Text
                key={tag.id}
                className="post-card-tag"
                style={{ color: tag.color, borderColor: tag.color }}
              >
                {tag.name}
              </Text>
            ))}
          </View>
        ) : null}
        <View className="post-card-author">
          {avatar ? <Image className="post-card-avatar" src={avatar} mode="aspectFill" /> : null}
          <Text className="post-card-author-name">{post.author.name ?? ""}</Text>
        </View>
      </View>
    </View>
  );
}
