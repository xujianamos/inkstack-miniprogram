import MarkdownIt from "markdown-it";

export type MdInline =
  | { type: "text"; text: string; bold: boolean; italic: boolean; strike: boolean; code: boolean }
  | { type: "link"; href: string; children: MdInline[] }
  | { type: "image"; src: string; alt: string; title: string }
  | { type: "break" };

export type MdCalloutVariant = "info" | "warning" | "error" | "success";

export type MdBlock =
  | { type: "heading"; level: 1 | 2 | 3 | 4 | 5 | 6; inlines: MdInline[] }
  | { type: "paragraph"; inlines: MdInline[] }
  | { type: "blockquote"; blocks: MdBlock[] }
  | { type: "list"; ordered: boolean; items: MdBlock[][] }
  | { type: "code"; language: string; code: string }
  | { type: "table"; head: MdInline[][]; rows: MdInline[][][] }
  | { type: "hr" }
  | { type: "image"; src: string; alt: string; title: string }
  | { type: "callout"; variant: MdCalloutVariant; blocks: MdBlock[] };

type MdToken = {
  type: string;
  tag: string;
  nesting: number;
  info: string;
  content: string;
  children: MdToken[] | null;
  attrGet(name: string): string | null;
};

type Marks = { bold: boolean; italic: boolean; strike: boolean; code: boolean };

const md = new MarkdownIt({ html: false, linkify: false });
const CALLOUT_SOURCE = '<Callout\\s+type=["\'](info|warning|error|success)["\']\\s*>([\\s\\S]*?)<\\/Callout>';

function findMatchingClose(tokens: MdToken[], openIndex: number): number {
  let depth = 0;
  for (let i = openIndex; i < tokens.length; i++) {
    const nesting = tokens[i].nesting;
    if (nesting === 1) depth++;
    else if (nesting === -1) {
      depth--;
      if (depth === 0) return i;
    }
  }
  return tokens.length - 1;
}

function convertInlineChildren(
  tokens: MdToken[],
  start: number,
  end: number,
  marks: Marks,
): MdInline[] {
  const result: MdInline[] = [];
  let i = start;

  while (i < end) {
    const token = tokens[i];

    if (token.type === "text" || token.type === "html_inline") {
      result.push({ type: "text", text: token.content, ...marks });
      i++;
    } else if (token.type === "code_inline") {
      result.push({ type: "text", text: token.content, ...marks, code: true });
      i++;
    } else if (token.type === "strong_open" || token.type === "em_open" || token.type === "s_open") {
      const closeIndex = findMatchingClose(tokens, i);
      const nextMarks: Marks = { ...marks };
      if (token.type === "strong_open") nextMarks.bold = true;
      if (token.type === "em_open") nextMarks.italic = true;
      if (token.type === "s_open") nextMarks.strike = true;
      result.push(...convertInlineChildren(tokens, i + 1, closeIndex, nextMarks));
      i = closeIndex + 1;
    } else if (token.type === "link_open") {
      const closeIndex = findMatchingClose(tokens, i);
      result.push({
        type: "link",
        href: token.attrGet("href") ?? "",
        children: convertInlineChildren(tokens, i + 1, closeIndex, marks),
      });
      i = closeIndex + 1;
    } else if (token.type === "image") {
      const alt = (token.children ?? []).map((child) => child.content).join("");
      result.push({
        type: "image",
        src: token.attrGet("src") ?? "",
        alt,
        title: token.attrGet("title") ?? "",
      });
      i++;
    } else if (token.type === "softbreak") {
      result.push({ type: "text", text: " ", ...marks });
      i++;
    } else if (token.type === "hardbreak") {
      result.push({ type: "break" });
      i++;
    } else {
      i++;
    }
  }

  return result;
}

function convertInline(token: MdToken | undefined): MdInline[] {
  if (!token?.children) return [];
  return convertInlineChildren(
    token.children,
    0,
    token.children.length,
    { bold: false, italic: false, strike: false, code: false },
  );
}

function parseBlocksFromTokens(tokens: MdToken[]): MdBlock[] {
  const blocks: MdBlock[] = [];
  let i = 0;

  while (i < tokens.length) {
    const token = tokens[i];

    if (token.type === "heading_open") {
      const level = Math.min(6, Math.max(1, Number(token.tag.slice(1)) || 1)) as
        1 | 2 | 3 | 4 | 5 | 6;
      const inline = tokens[i + 1]?.type === "inline" ? tokens[i + 1] : undefined;
      blocks.push({ type: "heading", level, inlines: convertInline(inline) });
      i += 3;
    } else if (token.type === "paragraph_open") {
      const inline = tokens[i + 1]?.type === "inline" ? tokens[i + 1] : undefined;
      blocks.push({ type: "paragraph", inlines: convertInline(inline) });
      i += 3;
    } else if (token.type === "blockquote_open") {
      const closeIndex = findMatchingClose(tokens, i);
      blocks.push({
        type: "blockquote",
        blocks: parseBlocksFromTokens(tokens.slice(i + 1, closeIndex)),
      });
      i = closeIndex + 1;
    } else if (token.type === "bullet_list_open" || token.type === "ordered_list_open") {
      const ordered = token.type === "ordered_list_open";
      const closeIndex = findMatchingClose(tokens, i);
      const items: MdBlock[][] = [];
      let k = i + 1;
      while (k < closeIndex) {
        if (tokens[k].type === "list_item_open") {
          const itemClose = findMatchingClose(tokens, k);
          items.push(parseBlocksFromTokens(tokens.slice(k + 1, itemClose)));
          k = itemClose + 1;
        } else {
          k++;
        }
      }
      blocks.push({ type: "list", ordered, items });
      i = closeIndex + 1;
    } else if (token.type === "fence") {
      const language = token.info.trim().split(/\s+/)[0] || "text";
      blocks.push({
        type: "code",
        language,
        code: token.content.replace(/\n$/, ""),
      });
      i++;
    } else if (token.type === "code_block") {
      blocks.push({
        type: "code",
        language: "text",
        code: token.content.replace(/\n$/, ""),
      });
      i++;
    } else if (token.type === "table_open") {
      const closeIndex = findMatchingClose(tokens, i);
      const head: MdInline[][] = [];
      const rows: MdInline[][][] = [];
      let inHead = false;
      let currentRow: MdInline[][] | null = null;
      let k = i + 1;
      while (k < closeIndex) {
        const cellToken = tokens[k];
        if (cellToken.type === "thead_open") inHead = true;
        else if (cellToken.type === "thead_close") inHead = false;
        else if (cellToken.type === "tr_open") currentRow = [];
        else if (cellToken.type === "tr_close") {
          if (currentRow) {
            if (inHead) head.push(...currentRow);
            else rows.push(currentRow);
          }
          currentRow = null;
        } else if (cellToken.type === "th_open" || cellToken.type === "td_open") {
          const inline = tokens[k + 1];
          if (inline?.type === "inline" && currentRow) {
            currentRow.push(convertInline(inline));
            k++;
          }
        }
        k++;
      }
      blocks.push({ type: "table", head, rows });
      i = closeIndex + 1;
    } else if (token.type === "hr") {
      blocks.push({ type: "hr" });
      i++;
    } else {
      i++;
    }
  }

  return blocks;
}

function findProtectedRanges(source: string): Array<[number, number]> {
  const ranges: Array<[number, number]> = [];
  const len = source.length;
  let i = 0;

  while (i < len) {
    const lineEndIdx = source.indexOf("\n", i);
    const lineEnd = lineEndIdx === -1 ? len : lineEndIdx;
    const line = source.slice(i, lineEnd);
    const fence = /^[ \t]{0,3}(`{3,}|~{3,})/.exec(line);

    if (fence) {
      const marker = fence[1];
      const char = marker[0];
      let end = len;
      let j = lineEnd === len ? len : lineEnd + 1;
      while (j < len) {
        const nextEndIdx = source.indexOf("\n", j);
        const nextEnd = nextEndIdx === -1 ? len : nextEndIdx;
        const nextLine = source.slice(j, nextEnd);
        const close = /^[ \t]{0,3}(`{3,}|~{3,})[ \t]*$/.exec(nextLine);
        if (close && close[1][0] === char && close[1].length >= marker.length) {
          end = nextEnd;
          j = nextEnd === len ? len : nextEnd + 1;
          break;
        }
        j = nextEnd === len ? len : nextEnd + 1;
      }
      ranges.push([i, end]);
      i = j;
      continue;
    }

    let k = i;
    while (k < lineEnd) {
      if (source[k] === "`") {
        let runEnd = k;
        while (runEnd < lineEnd && source[runEnd] === "`") runEnd++;
        const ticks = source.slice(k, runEnd);
        const close = source.indexOf(ticks, runEnd);
        if (close !== -1 && close < lineEnd) {
          const closeEnd = close + ticks.length;
          ranges.push([k, closeEnd]);
          k = closeEnd;
          continue;
        }
        k = runEnd;
        continue;
      }
      k++;
    }

    i = lineEnd === len ? len : lineEnd + 1;
  }

  return ranges;
}

function isProtectedIndex(index: number, ranges: Array<[number, number]>): boolean {
  return ranges.some(([start, end]) => index >= start && index <= end);
}

export function hasInlineImage(inlines: MdInline[]): boolean {
  return inlines.some((node) => {
    if (node.type === "image") return true;
    if (node.type === "link") return hasInlineImage(node.children);
    return false;
  });
}

function parsePlain(source: string): MdBlock[] {
  if (source.trim() === "") return [];
  const tokens = md.parse(source, {}) as unknown as MdToken[];
  return parseBlocksFromTokens(tokens);
}

export function parseMarkdown(markdown: string): MdBlock[] {
  if (!markdown || markdown.trim() === "") return [];

  const blocks: MdBlock[] = [];
  const calloutRe = new RegExp(CALLOUT_SOURCE, "g");
  const protectedRanges = findProtectedRanges(markdown);
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = calloutRe.exec(markdown)) !== null) {
    if (isProtectedIndex(match.index, protectedRanges)) {
      calloutRe.lastIndex = match.index + 1;
      continue;
    }
    const before = markdown.slice(lastIndex, match.index);
    if (before.trim() !== "") blocks.push(...parsePlain(before));
    blocks.push({
      type: "callout",
      variant: match[1] as MdCalloutVariant,
      blocks: parseMarkdown(match[2]),
    });
    lastIndex = calloutRe.lastIndex;
  }

  const rest = markdown.slice(lastIndex);
  if (rest.trim() !== "") blocks.push(...parsePlain(rest));

  return blocks;
}
