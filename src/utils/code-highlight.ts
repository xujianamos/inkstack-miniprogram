import hljs from "highlight.js/lib/common";

export type CodeSegment = { text: string; className: string };

const ENTITY_MAP: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#x27;": "'",
  "&#39;": "'",
};

function decodeEntities(text: string): string {
  return text.replace(/&(amp|lt|gt|quot|#x27|#39);/g, (entity) => ENTITY_MAP[entity] ?? entity);
}

export function highlightCode(code: string, language: string): CodeSegment[] {
  const lang = (language ?? "").trim().toLowerCase();
  if (!lang || !hljs.getLanguage(lang)) {
    return [{ text: code, className: "" }];
  }

  const html = hljs.highlight(code, { language: lang }).value;
  const segments: CodeSegment[] = [];
  const classes: string[] = [];
  const tokenRe = /<span class="([^"]*)">|<\/span>|([^<]+)/g;

  let match: RegExpExecArray | null;
  while ((match = tokenRe.exec(html)) !== null) {
    if (match[1] !== undefined) {
      classes.push(match[1]);
    } else if (match[2] !== undefined) {
      const text = decodeEntities(match[2]);
      if (!text) continue;
      const className = classes.length > 0 ? classes[classes.length - 1] : "";
      const prev = segments[segments.length - 1];
      if (prev && prev.className === className) {
        prev.text += text;
      } else {
        segments.push({ text, className });
      }
    } else if (match[0] === "</span>") {
      classes.pop();
    }
  }

  return segments;
}
