import type { Plugin } from "unified";
import { detectTextDirection } from "./bidi.js";

/**
 * Rehype plugin that adds `dir` (and `lang="fa"` for RTL) to Markdown block elements
 * based on their own text content. This is what makes mixed-language agent replies
 * behave like a native RTL reader: each Persian paragraph/list item/table cell is
 * right-aligned on its own, while pure-English paragraphs and code stay left-to-right.
 *
 * Code-ish elements are skipped so code blocks and inline code are never flipped.
 */
interface HastNode {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

const BLOCK_TAGS = new Set([
  "p",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "li",
  "blockquote",
  "td",
  "th",
  "table",
  "ul",
  "ol",
  "dd",
  "dt",
]);

const SKIP_TEXT_TAGS = new Set([
  "pre",
  "code",
  "kbd",
  "samp",
  "svg",
  "math",
  "script",
  "style",
  "textarea",
]);

// When measuring a list item or table cell, don't let nested blocks (a nested list,
// a nested table, a blockquote) dictate the outer element's direction.
const NESTED_BLOCK_TAGS = new Set(["ul", "ol", "table", "pre", "blockquote"]);

function collectText(node: HastNode, skipNestedBlocks: boolean): string {
  if (node.type === "text") return node.value ?? "";
  if (node.type === "element") {
    if (node.tagName && SKIP_TEXT_TAGS.has(node.tagName)) return "";
    if (skipNestedBlocks && node.tagName && NESTED_BLOCK_TAGS.has(node.tagName)) return "";
  }
  return (node.children ?? []).map((child) => collectText(child, skipNestedBlocks)).join(" ");
}

/** Table direction follows its header row (natural language), not code-heavy cells. */
function collectTableHeaderText(table: HastNode): string {
  const findFirstRow = (node: HastNode): HastNode | null => {
    for (const child of node.children ?? []) {
      if (child.type !== "element") continue;
      if (child.tagName === "tr") return child;
      const nested = findFirstRow(child);
      if (nested) return nested;
    }
    return null;
  };
  const headerRow = findFirstRow(table);
  return headerRow ? collectText(headerRow, false) : collectText(table, false);
}

export const rehypeBidiAutoPlugin: Plugin = function rehypeBidiAutoPlugin() {
  return (tree: unknown) => {
    const visit = (node: HastNode) => {
      if (node.type === "element" && node.tagName) {
        const tagName = node.tagName;
        if (SKIP_TEXT_TAGS.has(tagName)) return;

        if (BLOCK_TAGS.has(tagName)) {
          const skipNestedBlocks = tagName === "li" || tagName === "td" || tagName === "th";
          const text =
            tagName === "table"
              ? collectTableHeaderText(node)
              : collectText(node, skipNestedBlocks);
          const direction = detectTextDirection(text, {
            persianBias: tagName === "table",
          });
          if (direction) {
            node.properties = {
              ...node.properties,
              dir: direction,
              ...(direction === "rtl" ? { lang: "fa" } : {}),
            };
          }
        }
      }

      for (const child of node.children ?? []) {
        visit(child);
      }
    };

    visit(tree as HastNode);
  };
};
