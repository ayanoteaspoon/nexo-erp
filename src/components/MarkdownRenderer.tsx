import React, { useState } from 'react'
import { Icon } from '@/components/ui/icon'

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  }

  return (
    <div className="my-3 overflow-hidden rounded-2xl bg-code-bg ring-1 ring-outline-variant">
      <div className="flex items-center justify-between bg-code-header px-3.5 py-1.5 text-xs text-on-surface-variant">
        <span className="font-mono text-[11px] uppercase tracking-wider">
          {language || 'code'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium text-on-surface-variant transition-colors duration-100 hover:bg-surface-container-high hover:text-on-surface"
        >
          <Icon name={copied ? 'check' : 'content_copy'} size={14} />
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="overflow-x-auto p-3.5 font-mono text-[12.5px] leading-[1.6] text-on-surface">
        <code>{code}</code>
      </pre>
    </div>
  )
}

function renderInline(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = []
  const regex = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index))
    }
    const token = match[0]
    if (token.startsWith('`')) {
      parts.push(
        <code
          key={match.index}
          className="rounded-md bg-surface-container-high px-1.5 py-0.5 font-mono text-[12.5px] text-on-surface"
        >
          {token.slice(1, -1)}
        </code>
      )
    } else if (token.startsWith('**')) {
      parts.push(
        <strong key={match.index} className="font-semibold text-on-surface">
          {token.slice(2, -2)}
        </strong>
      )
    } else if (token.startsWith('*')) {
      parts.push(
        <em key={match.index} className="italic text-on-surface-variant">
          {token.slice(1, -1)}
        </em>
      )
    }
    lastIndex = match.index + token.length
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex))
  }
  return parts
}

function renderTextBlocks(block: string, keyPrefix: string) {
  const lines = block.split('\n')
  const elements: React.ReactNode[] = []
  let listItems: { ordered: boolean; text: string }[] = []

  const flushList = (idx: number) => {
    if (listItems.length === 0) return
    const isOrdered = listItems[0].ordered
    const Tag = isOrdered ? 'ol' : 'ul'
    elements.push(
      <Tag
        key={`${keyPrefix}-list-${idx}`}
        className={
          isOrdered
            ? 'my-2 list-decimal space-y-1.5 pl-5 text-[14px] leading-relaxed'
            : 'my-2 list-disc space-y-1.5 pl-5 text-[14px] leading-relaxed'
        }
      >
        {listItems.map((item, i) => (
          <li key={i} className="text-on-surface">
            {renderInline(item.text)}
          </li>
        ))}
      </Tag>
    )
    listItems = []
  }

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trimEnd()
    const unorderedMatch = line.match(/^[-*]\s+(.+)/)
    const orderedMatch = line.match(/^\d+\.\s+(.+)/)

    if (unorderedMatch) {
      if (listItems.length && listItems[0].ordered) flushList(idx)
      listItems.push({ ordered: false, text: unorderedMatch[1] })
      return
    }
    if (orderedMatch) {
      if (listItems.length && !listItems[0].ordered) flushList(idx)
      listItems.push({ ordered: true, text: orderedMatch[1] })
      return
    }

    flushList(idx)

    if (!line.trim()) return

    if (line.startsWith('### ')) {
      elements.push(
        <h3
          key={`${keyPrefix}-h3-${idx}`}
          className="mb-1.5 mt-4 text-[15px] font-medium tracking-[-0.01em] text-on-surface first:mt-0"
        >
          {renderInline(line.slice(4))}
        </h3>
      )
    } else if (line.startsWith('## ')) {
      elements.push(
        <h2
          key={`${keyPrefix}-h2-${idx}`}
          className="mb-2 mt-4 text-[16px] font-medium tracking-[-0.01em] text-on-surface first:mt-0"
        >
          {renderInline(line.slice(3))}
        </h2>
      )
    } else if (line.startsWith('> ')) {
      elements.push(
        <blockquote
          key={`${keyPrefix}-bq-${idx}`}
          className="my-2.5 rounded-r-xl border-l-2 border-primary bg-surface-container px-3.5 py-2 text-[13.5px] text-on-surface"
        >
          {renderInline(line.slice(2))}
        </blockquote>
      )
    } else {
      elements.push(
        <p key={`${keyPrefix}-p-${idx}`} className="my-2 text-[14px] leading-[1.65] text-on-surface first:mt-0">
          {renderInline(line)}
        </p>
      )
    }
  })

  flushList(lines.length)
  return elements
}

export const MarkdownRenderer = React.memo(function MarkdownRenderer({
  content,
  streaming = false,
}: {
  content: string
  streaming?: boolean
}) {
  // Split fenced code blocks cleanly, even while still streaming an unclosed fence
  const segments: Array<{ type: 'text' | 'code'; lang?: string; value: string }> = []
  const fenceRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)(?:```|$)/g
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = fenceRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: 'text', value: content.slice(lastIndex, match.index) })
    }
    segments.push({ type: 'code', lang: match[1], value: match[2].replace(/\n$/, '') })
    lastIndex = match.index + match[0].length
  }

  if (lastIndex < content.length) {
    segments.push({ type: 'text', value: content.slice(lastIndex) })
  }

  return (
    <div className="min-w-0 break-words">
      {segments.map((seg, i) =>
        seg.type === 'code' ? (
          <CodeBlock key={i} language={seg.lang ?? ''} code={seg.value} />
        ) : (
          <React.Fragment key={i}>{renderTextBlocks(seg.value, `seg-${i}`)}</React.Fragment>
        )
      )}
      {streaming && <span className="streaming-cursor" aria-hidden="true" />}
    </div>
  )
})
