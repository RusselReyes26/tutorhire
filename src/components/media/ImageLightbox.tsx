import { Icon } from '@iconify/react'
import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import '@/styles/image-lightbox.css'

function isPdfUrl(url: string): boolean {
  // Prefer extension so Cloudinary /raw/ uploads (Word/TXT) are not forced into the PDF iframe.
  if (/\.(docx?|txt|rtf)(\?|$)/i.test(url)) return false
  if (/\.pdf(\?|$)/i.test(url)) return true
  return url.includes('/raw/upload/')
}

interface ImageLightboxProps {
  src: string | null
  alt?: string
  open: boolean
  onClose: () => void
}

/** Site-wide image/PDF preview overlay — Escape or click backdrop to close. */
export function ImageLightbox({
  src,
  alt = 'Preview',
  open,
  onClose,
}: ImageLightboxProps) {
  useEffect(() => {
    if (!open) return

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onClose])

  if (!open || !src) return null

  const pdf = isPdfUrl(src)

  return createPortal(
    <div
      className="image-lightbox open"
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      onClick={onClose}
    >
      <button
        type="button"
        className="image-lightbox-close"
        aria-label="Close"
        onClick={onClose}
      >
        <Icon icon="ph:x" width={18} />
      </button>
      {pdf ? (
        <iframe
          title={alt}
          src={src}
          className="image-lightbox-frame"
          onClick={(event) => event.stopPropagation()}
        />
      ) : (
        <img
          src={src}
          alt={alt}
          className="image-lightbox-img"
          onClick={(event) => event.stopPropagation()}
        />
      )}
    </div>,
    document.body,
  )
}
