import { JSDOM } from "jsdom"

// Targetprocess descriptions are HTML; img tags are the only place an
// embedded (as opposed to attached) image's location lives.
export function extractImageUrls(html: string): string[] {
  if (!html) return []

  const dom = new JSDOM(`<html><body><div id="content">${html}</div></body></html>`)
  const imgs = dom.window.document.querySelectorAll("#content img")

  const urls = new Set<string>()
  for (const img of imgs) {
    const src = img.getAttribute("src")
    if (src) urls.add(src)
  }

  return Array.from(urls)
}

// Converts a Targetprocess rich-text (HTML) description into lightweight Markdown.
// Plain `textContent` drops all formatting, so struck-through ("no longer relevant")
// text, lists, headings and even line breaks become indistinguishable. This keeps
// that meaning in a form an LLM can read: ~~strike~~, **bold**, _italic_, lists,
// headings, links and line breaks.
export function htmlToMarkdown(html: string | null | undefined): string {
  if (!html) return ""
  const dom = new JSDOM(`<html><body><div id="content">${html}</div></body></html>`)
  return htmlNodeToMarkdown(dom.window.document.getElementById("content"))
}

const BLOCK_TAGS = new Set([
  "P", "DIV", "SECTION", "ARTICLE", "HEADER", "FOOTER", "BLOCKQUOTE", "PRE",
  "H1", "H2", "H3", "H4", "H5", "H6", "UL", "OL", "LI", "TABLE", "TR", "HR",
])

function isStruck(el: Element): boolean {
  const tag = el.tagName
  if (tag === "S" || tag === "STRIKE" || tag === "DEL") return true
  const style = (el.getAttribute("style") || "").toLowerCase()
  return /text-decoration[^;]*line-through/.test(style)
}

function isBold(el: Element): boolean {
  if (el.tagName === "B" || el.tagName === "STRONG") return true
  const style = (el.getAttribute("style") || "").toLowerCase()
  return /font-weight\s*:\s*(bold|[6-9]00)/.test(style)
}

function isItalic(el: Element): boolean {
  if (el.tagName === "I" || el.tagName === "EM") return true
  const style = (el.getAttribute("style") || "").toLowerCase()
  return /font-style\s*:\s*italic/.test(style)
}

function wrap(text: string, marker: string): string {
  // Keep surrounding whitespace outside the markers so Markdown still parses.
  const m = text.match(/^(\s*)([\s\S]*?)(\s*)$/)
  if (!m || !m[2]) return text
  return `${m[1]}${marker}${m[2]}${marker}${m[3]}`
}

function renderChildren(node: Node, ctx: { listDepth: number }): string {
  let out = ""
  node.childNodes.forEach((child) => { out += renderNode(child, ctx) })
  return out
}

function renderNode(node: Node, ctx: { listDepth: number }): string {
  // 3 = TEXT_NODE, 1 = ELEMENT_NODE
  if (node.nodeType === 3) return (node.textContent || "").replace(/\s+/g, " ")
  if (node.nodeType !== 1) return ""

  const el = node as Element
  const tag = el.tagName

  if (tag === "SCRIPT" || tag === "STYLE") return ""
  if (tag === "BR") return "\n"
  if (tag === "HR") return "\n\n---\n\n"
  if (tag === "IMG") {
    const alt = el.getAttribute("alt") || "image"
    return `[${alt}]`
  }

  if (tag === "UL" || tag === "OL") {
    const items = Array.from(el.children).filter((c) => c.tagName === "LI")
    const inner = { listDepth: ctx.listDepth + 1 }
    const lines = items.map((li, i) => {
      const bullet = tag === "OL" ? `${i + 1}.` : "-"
      // Continuation lines (incl. nested lists) are indented under the bullet;
      // nesting depth accumulates through the parent item's indentation.
      const body = collapse(renderChildren(li, inner)).replace(/\n/g, "\n  ")
      return `${bullet} ${body}`
    })
    return `\n${lines.join("\n")}\n`
  }

  let text = renderChildren(el, ctx)

  if (/^H[1-6]$/.test(tag)) {
    const level = Number(tag[1])
    return `\n\n${"#".repeat(level)} ${collapse(text)}\n\n`
  }
  if (tag === "A") {
    const href = el.getAttribute("href")
    const label = text.trim()
    if (href && label && href !== label) text = `[${label}](${href})`
  }
  if (tag === "CODE" && el.parentElement?.tagName !== "PRE") text = wrap(text, "`")
  if (isBold(el)) text = wrap(text, "**")
  if (isItalic(el)) text = wrap(text, "_")
  if (isStruck(el)) text = wrap(text, "~~")

  if (tag === "TD" || tag === "TH") return ` ${text.trim()} |`
  if (tag === "TR") return `\n|${text}\n`
  if (BLOCK_TAGS.has(tag)) return `\n\n${text}\n\n`
  return text
}

function collapse(text: string): string {
  return text
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+(?=[^\s\-\d])/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

export function htmlNodeToMarkdown(node: Node | null | undefined): string {
  if (!node) return ""
  return collapse(renderChildren(node, { listDepth: 0 }))
}
