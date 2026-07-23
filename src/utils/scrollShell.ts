/** Scroll a page section into view inside dashboard shells (window or nested overflow). */
export function scrollShellToElementId(
  elementId: string,
  options?: { offset?: number; behavior?: ScrollBehavior },
): boolean {
  const el = document.getElementById(elementId)
  if (!el) return false

  const offset = options?.offset ?? 80
  const behavior = options?.behavior ?? 'smooth'
  const scrollParent = findScrollParent(el)

  if (scrollParent === window) {
    const top = el.getBoundingClientRect().top + window.scrollY - offset
    window.scrollTo({ top: Math.max(0, top), behavior })
  } else {
    const parent = scrollParent as HTMLElement
    const top =
      el.getBoundingClientRect().top -
      parent.getBoundingClientRect().top +
      parent.scrollTop -
      offset
    parent.scrollTo({ top: Math.max(0, top), behavior })
  }

  return true
}

function findScrollParent(el: HTMLElement): HTMLElement | Window {
  let parent = el.parentElement
  while (parent) {
    const { overflowY } = getComputedStyle(parent)
    const canScroll =
      (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') &&
      parent.scrollHeight > parent.clientHeight + 1
    if (canScroll) return parent
    parent = parent.parentElement
  }
  return window
}

/** Retry until the target exists (SPA route/data loading). */
export function scrollShellToElementIdWhenReady(
  elementId: string,
  options?: { offset?: number; behavior?: ScrollBehavior; maxAttempts?: number; delayMs?: number },
): () => void {
  let attempts = 0
  const maxAttempts = options?.maxAttempts ?? 40
  const delayMs = options?.delayMs ?? 50
  let frame = 0
  let timer = 0
  let confirmTimer = 0
  let cancelled = false

  const tick = () => {
    if (cancelled) return
    if (scrollShellToElementId(elementId, options)) {
      confirmTimer = window.setTimeout(() => {
        if (!cancelled) scrollShellToElementId(elementId, options)
      }, 200)
      return
    }
    attempts += 1
    if (attempts >= maxAttempts) return
    frame = window.requestAnimationFrame(tick)
  }

  timer = window.setTimeout(() => {
    if (cancelled) return
    tick()
  }, delayMs)

  return () => {
    cancelled = true
    window.clearTimeout(timer)
    window.clearTimeout(confirmTimer)
    window.cancelAnimationFrame(frame)
  }
}
