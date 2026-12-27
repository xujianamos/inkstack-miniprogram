import { useCallback, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Image, ScrollView, Text, View } from "@tarojs/components";
import Taro from "@tarojs/taro";
import { highlightCode } from "@/utils/code-highlight";
import { getApiBase, resolveImageUrl } from "@/utils/image-url";
import { extractInternalSlug } from "@/utils/link";
import { hasInlineImage, parseMarkdown } from "@/utils/markdown";
import type { MdBlock, MdCalloutVariant, MdInline } from "@/utils/markdown";
import "./index.scss";

const CALLOUT_ICONS: Record<MdCalloutVariant, string> = {
  info: "💡",
  warning: "⚠️",
  error: "❌",
  success: "✅",
};

export default function MarkdownView({ content }: { content: string }) {
  const blocks = useMemo(() => parseMarkdown(content), [content]);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const apiBase = getApiBase();

  const markFailed = useCallback((rawSrc: string) => {
    setFailedImages((prev) => (prev[rawSrc] ? prev : { ...prev, [rawSrc]: true }));
  }, []);

  const renderImage = (rawSrc: string, alt: string) => {
    const src = resolveImageUrl(rawSrc, apiBase);
    if (!src || failedImages[rawSrc]) {
      return <View className="md-image-fallback">{alt || "图片加载失败"}</View>;
    }
    return (
      <Image
        className="md-image"
        src={src}
        mode="widthFix"
        lazyLoad
        onClick={() => Taro.previewImage({ urls: [src], current: src })}
        onError={() => markFailed(rawSrc)}
      />
    );
  };

  const handleLink = (href: string) => {
    const slug = extractInternalSlug(href, apiBase);
    if (slug) {
      Taro.navigateTo({ url: `/pages/post/index?slug=${encodeURIComponent(slug)}` });
      return;
    }
    if (href === "" || href.startsWith("#")) return;
    Taro.setClipboardData({ data: href });
    Taro.showToast({ title: "链接已复制", icon: "none" });
  };

  const renderInlines = (inlines: MdInline[], keyPrefix: string): ReactNode[] =>
    inlines.map((node, index) => {
      const key = `${keyPrefix}-${index}`;

      if (node.type === "break") {
        return (
          <Text key={key} className="md-break">
            {"\n"}
          </Text>
        );
      }
      if (node.type === "image") {
        return (
          <View key={key} className="md-inline-image">
            {renderImage(node.src, node.alt)}
          </View>
        );
      }
      if (node.type === "link") {
        const linkClass = "md-link";
        const onClick = () => handleLink(node.href);
        if (hasInlineImage(node.children)) {
          return (
            <View key={key} className={linkClass} onClick={onClick}>
              {renderInlines(node.children, key)}
            </View>
          );
        }
        return (
          <Text key={key} className={linkClass} onClick={onClick}>
            {renderInlines(node.children, key)}
          </Text>
        );
      }

      const classes = ["md-text"];
      if (node.bold) classes.push("md-bold");
      if (node.italic) classes.push("md-italic");
      if (node.strike) classes.push("md-strike");
      if (node.code) classes.push("md-inline-code");

      return (
        <Text key={key} className={classes.join(" ")}>
          {node.text}
        </Text>
      );
    });

  const renderBlocks = (list: MdBlock[], keyPrefix: string): ReactNode[] =>
    list.map((block, index) => {
      const key = `${keyPrefix}-${index}`;

      switch (block.type) {
        case "heading": {
          const headingClass = `md-heading md-h${block.level}`;
          if (hasInlineImage(block.inlines)) {
            return (
              <View key={key} className={headingClass}>
                {renderInlines(block.inlines, key)}
              </View>
            );
          }
          return (
            <Text key={key} className={headingClass}>
              {renderInlines(block.inlines, key)}
            </Text>
          );
        }
        case "paragraph":
          return (
            <View key={key} className="md-paragraph">
              {renderInlines(block.inlines, key)}
            </View>
          );
        case "blockquote":
          return (
            <View key={key} className="md-blockquote">
              {renderBlocks(block.blocks, key)}
            </View>
          );
        case "list":
          return (
            <View key={key} className="md-list">
              {block.items.map((item, itemIndex) => (
                <View key={`${key}-${itemIndex}`} className="md-list-item">
                  <Text className="md-list-marker">
                    {block.ordered ? `${itemIndex + 1}.` : "•"}
                  </Text>
                  <View className="md-list-content">
                    {renderBlocks(item, `${key}-${itemIndex}`)}
                  </View>
                </View>
              ))}
            </View>
          );
        case "code": {
          const segments = highlightCode(block.code, block.language);
          return (
            <View key={key} className="md-code-wrap">
              {block.language && block.language !== "text" ? (
                <Text className="md-code-lang">{block.language}</Text>
              ) : null}
              <ScrollView scrollX className="md-code-block">
                <Text className="md-code">
                  {segments.map((segment, segIndex) => (
                    <Text key={segIndex} className={segment.className}>
                      {segment.text}
                    </Text>
                  ))}
                </Text>
              </ScrollView>
            </View>
          );
        }
        case "table":
          return (
            <ScrollView key={key} scrollX className="md-table-scroll">
              <View className="md-table">
                <View className="md-table-row md-table-head">
                  {block.head.map((cell, cellIndex) => (
                    <View key={cellIndex} className="md-table-cell md-table-th">
                      {renderInlines(cell, `${key}-h-${cellIndex}`)}
                    </View>
                  ))}
                </View>
                {block.rows.map((row, rowIndex) => (
                  <View key={rowIndex} className="md-table-row">
                    {row.map((cell, cellIndex) => (
                      <View key={cellIndex} className="md-table-cell">
                        {renderInlines(cell, `${key}-${rowIndex}-${cellIndex}`)}
                      </View>
                    ))}
                  </View>
                ))}
              </View>
            </ScrollView>
          );
        case "hr":
          return <View key={key} className="md-hr" />;
        case "image":
          return (
            <View key={key} className="md-image-block">
              {renderImage(block.src, block.alt)}
            </View>
          );
        case "callout":
          return (
            <View key={key} className={`md-callout md-callout-${block.variant}`}>
              <Text className="md-callout-icon">{CALLOUT_ICONS[block.variant]}</Text>
              <View className="md-callout-body">{renderBlocks(block.blocks, key)}</View>
            </View>
          );
        default:
          return null;
      }
    });

  return <View className="md-view">{renderBlocks(blocks, "md")}</View>;
}
