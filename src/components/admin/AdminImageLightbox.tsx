import { ImageLightbox } from '@/components/media/ImageLightbox'

interface AdminImageLightboxProps {
  src: string | null
  alt?: string
  open: boolean
  onClose: () => void
}

/** @deprecated Prefer ImageLightbox — kept as a thin admin alias. */
export function AdminImageLightbox({
  src,
  alt = 'Document preview',
  open,
  onClose,
}: AdminImageLightboxProps) {
  return <ImageLightbox src={src} alt={alt} open={open} onClose={onClose} />
}
