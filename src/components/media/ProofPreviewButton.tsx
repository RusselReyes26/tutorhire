import { Icon } from '@iconify/react'
import { useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { ImageLightbox } from '@/components/media/ImageLightbox'

interface ProofPreviewButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'type'> {
  url: string
  label?: string
  alt?: string
  icon?: string
  children?: ReactNode
}

/** Opens payment/refund proof in the shared site lightbox instead of a new tab. */
export function ProofPreviewButton({
  url,
  label = 'View proof',
  alt = 'Proof preview',
  icon = 'ph:image',
  className = '',
  children,
  ...rest
}: ProofPreviewButtonProps) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        className={className}
        onClick={() => setOpen(true)}
        {...rest}
      >
        {children ?? (
          <>
            <Icon icon={icon} width={14} />
            {label}
          </>
        )}
      </button>
      <ImageLightbox src={url} alt={alt} open={open} onClose={() => setOpen(false)} />
    </>
  )
}
