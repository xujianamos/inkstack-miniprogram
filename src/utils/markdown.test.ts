import { describe, expect, it } from "vitest";
import { hasInlineImage, parseMarkdown } from "./markdown";

describe("parseMarkdown", () => {
  it("returns an empty array for blank input", () => {
    expect(parseMarkdown("")).toEqual([]);
    expect(parseMarkdown("   \n\n ")).toEqual([]);
  });

  it("parses headings, paragraphs and inline marks", () => {
    const blocks = parseMarkdown("## 标题\n\n正文 **粗体** *斜体* ~~删除~~ `代码` 结束");
    expect(blocks).toHaveLength(2);
    expect(blocks[0]).toEqual({
      type: "heading",
      level: 2,
      inlines: [{ type: "text", text: "标题", bold: false, italic: false, strike: false, code: false }],
    });
    expect(blocks[1].type).toBe("paragraph");
    if (blocks[1].type !== "paragraph") return;
    expect(blocks[1].inlines).toContainEqual({
      type: "text",
      text: "粗体",
      bold: true,
      italic: false,
      strike: false,
      code: false,
    });
    expect(blocks[1].inlines).toContainEqual({
      type: "text",
      text: "斜体",
      bold: false,
      italic: true,
      strike: false,
      code: false,
    });
    expect(blocks[1].inlines).toContainEqual({
      type: "text",
      text: "删除",
      bold: false,
      italic: false,
      strike: true,
      code: false,
    });
    expect(blocks[1].inlines).toContainEqual({
      type: "text",
      text: "代码",
      bold: false,
      italic: false,
      strike: false,
      code: true,
    });
  });

  it("parses fenced code blocks with language", () => {
    expect(parseMarkdown("```ts\nconst a = 1;\n```")).toEqual([
      { type: "code", language: "ts", code: "const a = 1;" },
    ]);
    expect(parseMarkdown("```\nplain\n```")).toEqual([
      { type: "code", language: "text", code: "plain" },
    ]);
  });

  it("parses lists, blockquotes, tables, images, links and hr", () => {
    const blocks = parseMarkdown(
      [
        "- 第一项",
        "- 第二项",
        "",
        "> 引用内容",
        "",
        "| 列1 | 列2 |",
        "| --- | --- |",
        "| a | b |",
        "",
        "![封面](https://example.com/a.png \"标题\")",
        "",
        "[站内文章](/blog/hello)",
        "",
        "---",
      ].join("\n"),
    );

    expect(blocks.map((b) => b.type)).toEqual([
      "list",
      "blockquote",
      "table",
      "paragraph",
      "paragraph",
      "hr",
    ]);

    const list = blocks[0];
    if (list.type !== "list") return;
    expect(list.ordered).toBe(false);
    expect(list.items).toHaveLength(2);

    const table = blocks[2];
    if (table.type !== "table") return;
    expect(table.head).toHaveLength(2);
    expect(table.rows).toHaveLength(1);

    const imageParagraph = blocks[3];
    if (imageParagraph.type === "paragraph") {
      expect(imageParagraph.inlines).toContainEqual({
        type: "image",
        src: "https://example.com/a.png",
        alt: "封面",
        title: "标题",
      });
    }

    const linkParagraph = blocks[4];
    if (linkParagraph.type === "paragraph") {
      expect(linkParagraph.inlines).toContainEqual({
        type: "link",
        href: "/blog/hello",
        children: [
          { type: "text", text: "站内文章", bold: false, italic: false, strike: false, code: false },
        ],
      });
    }
  });

  it("parses Callout blocks with markdown inside", () => {
    const blocks = parseMarkdown(
      [
        "前文",
        "",
        '<Callout type="warning">',
        "注意 **重点**",
        "",
        "- 条目",
        "</Callout>",
        "",
        "后文",
      ].join("\n"),
    );
    expect(blocks.map((b) => b.type)).toEqual(["paragraph", "callout", "paragraph"]);
    const callout = blocks[1];
    if (callout.type !== "callout") return;
    expect(callout.variant).toBe("warning");
    expect(callout.blocks.map((b) => b.type)).toEqual(["paragraph", "list"]);
  });

  it("does not treat Callout tags inside fenced or inline code as callouts", () => {
    const blocks = parseMarkdown(
      [
        "```md",
        '<Callout type="info">',
        "示例",
        "</Callout>",
        "```",
        "",
        "行内 `<Callout type=\"info\">x</Callout>` 代码",
        "",
        '<Callout type="success">',
        "真实提示",
        "</Callout>",
      ].join("\n"),
    );
    expect(blocks.map((b) => b.type)).toEqual(["code", "paragraph", "callout"]);
    const code = blocks[0];
    if (code.type !== "code") return;
    expect(code.language).toBe("md");
    expect(code.code).toContain('<Callout type="info">');
    expect(code.code).toContain("</Callout>");
    const callout = blocks[2];
    if (callout.type !== "callout") return;
    expect(callout.variant).toBe("success");
  });

  it("detects inline images including images nested inside links", () => {
    expect(
      hasInlineImage([{ type: "text", text: "x", bold: false, italic: false, strike: false, code: false }]),
    ).toBe(false);
    expect(hasInlineImage([{ type: "image", src: "a", alt: "", title: "" }])).toBe(true);
    expect(
      hasInlineImage([
        { type: "link", href: "/x", children: [{ type: "image", src: "a", alt: "", title: "" }] },
      ]),
    ).toBe(true);
  });

  it("degrades unknown callout types, unclosed callouts and unknown MDX components to text", () => {
    const unknown = parseMarkdown('<Callout type="danger">x</Callout>');
    expect(unknown).toHaveLength(1);
    expect(unknown[0].type).toBe("paragraph");

    expect(() => parseMarkdown('<Callout type="info">\n未闭合')).not.toThrow();

    const mdx = parseMarkdown("<Tabs>foo</Tabs>");
    expect(mdx.length).toBeGreaterThan(0);
    expect(mdx.some((b) => b.type === "paragraph")).toBe(true);
  });
});
