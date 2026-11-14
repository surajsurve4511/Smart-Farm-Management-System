import type { ReactNode } from 'react'

type Block =
  | { type: 'heading'; level: number; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'list'; ordered: boolean; items: string[] }

function parseBlocks(markdown: string): Block[] {
  const blocks: Block[] = []
  let paragraph: string[] = []
  let list: { ordered: boolean; items: string[] } | null = null
  const flushParagraph = () => {
    if (paragraph.length) blocks.push({ type: 'paragraph', text: paragraph.join(' ') })
    paragraph = []
  }
  const flushList = () => {
    if (list) blocks.push({ type: 'list', ...list })
    list = null
  }

  for (const sourceLine of markdown.replace(/\r/g, '').split('\n')) {
    const line = sourceLine.trim()
    if (!line) { flushParagraph(); flushList(); continue }
    const heading = line.match(/^(#{1,3})\s+(.+)$/)
    if (heading) {
      flushParagraph(); flushList()
      blocks.push({ type: 'heading', level: heading[1].length, text: heading[2] })
      continue
    }
    const item = line.match(/^(?:[-*+]\s+|(\d+)\.\s+)(.+)$/)
    if (item) {
      flushParagraph()
      const ordered = Boolean(item[1])
      if (!list || list.ordered !== ordered) { flushList(); list = { ordered, items: [] } }
      list.items.push(item[2])
      continue
    }
    flushList()
    paragraph.push(line)
  }
  flushParagraph(); flushList()
  return blocks
}

function inlineText(text: string, keyPrefix: string): ReactNode[] {
  const pattern = /(\*\*[^*]+?\*\*|__.+?__|`[^`]+`|\*[^*]+?\*)/g
  return text.split(pattern).filter(Boolean).map((part, index) => {
    const key = `${keyPrefix}-${index}`
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={key}>{part.slice(2, -2)}</strong>
    if (part.startsWith('__') && part.endsWith('__')) return <strong key={key}>{part.slice(2, -2)}</strong>
    if (part.startsWith('`') && part.endsWith('`')) return <code key={key}>{part.slice(1, -1)}</code>
    if (part.startsWith('*') && part.endsWith('*')) return <em key={key}>{part.slice(1, -1)}</em>
    return part
  })
}

/** Render the limited Markdown used by AI responses without injecting HTML. */
export function FormattedText({ text, className = '' }: { text: string; className?: string }) {
  return <div className={`formatted-text ${className}`.trim()}>
    {parseBlocks(text).map((block, index) => {
      if (block.type === 'heading') {
        const Heading = block.level === 1 ? 'h2' : block.level === 2 ? 'h3' : 'h4'
        return <Heading key={index}>{inlineText(block.text, `h${index}`)}</Heading>
      }
      if (block.type === 'paragraph') return <p key={index}>{inlineText(block.text, `p${index}`)}</p>
      const List = block.ordered ? 'ol' : 'ul'
      return <List key={index}>{block.items.map((item, itemIndex) => <li key={itemIndex}>{inlineText(item, `l${index}-${itemIndex}`)}</li>)}</List>
    })}
  </div>
}
