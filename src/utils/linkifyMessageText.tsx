import type { ReactNode } from 'react'

/** Match http(s) URLs; trim trailing punctuation that usually isn't part of the link. */
const URL_PATTERN = /https?:\/\/[^\s<>"']+/gi
const TRAILING_PUNCT = /[.,!?;:)]+$/

export function linkifyMessageText(text: string): ReactNode[] {
  const nodes: ReactNode[] = []
  let lastIndex = 0
  let match: RegExpExecArray | null
  const pattern = new RegExp(URL_PATTERN.source, URL_PATTERN.flags)

  while ((match = pattern.exec(text)) !== null) {
    const start = match.index
    if (start > lastIndex) {
      nodes.push(text.slice(lastIndex, start))
    }

    let href = match[0]
    let trailing = ''
    const punct = href.match(TRAILING_PUNCT)
    if (punct) {
      trailing = punct[0]
      href = href.slice(0, -trailing.length)
    }

    if (href) {
      nodes.push(
        <a
          key={`link-${start}`}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="msg-bubble-link"
          onClick={(e) => e.stopPropagation()}
        >
          {href}
        </a>,
      )
    }
    if (trailing) nodes.push(trailing)

    lastIndex = start + match[0].length
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex))
  }

  return nodes.length > 0 ? nodes : [text]
}
