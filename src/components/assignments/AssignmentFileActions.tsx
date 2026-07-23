import { Icon } from '@iconify/react'
import { useState } from 'react'
import { ImageLightbox } from '@/components/media/ImageLightbox'
import { getCredentialFileViewUrl, getSubmissionDownloadUrl } from '@/services/storage'
import { isViewableImageUrl } from '@/utils/adminVerificationDisplay'

interface AssignmentFileActionsProps {
  url: string
  fileName?: string | null
}

function fileNameHint(url: string, fileName?: string | null): string {
  return (fileName ?? url.split('/').pop()?.split('?')[0] ?? '').toLowerCase()
}

/** PDF and images open in the in-app lightbox; Word/TXT open in a new tab. */
export function canPreviewAssignmentFileInModal(url: string, fileName?: string | null): boolean {
  const name = fileNameHint(url, fileName)
  if (name.endsWith('.pdf') || /\.pdf(\?|$)/i.test(url)) return true
  if (/\.(jpe?g|png)(\?|$)/i.test(name)) return true
  return isViewableImageUrl(url)
}

export function getAssignmentFilePreviewUrl(url: string, fileName?: string | null): string {
  const name = fileNameHint(url, fileName)
  if (name.endsWith('.pdf') || /\.pdf(\?|$)/i.test(url) || url.includes('/raw/upload/')) {
    if (/\.(docx?|txt)(\?|$)/i.test(name)) return url.split('?')[0]
    return getCredentialFileViewUrl(url, 'application/pdf', fileName)
  }
  return url.split('?')[0]
}

export function AssignmentFileActions({ url, fileName }: AssignmentFileActionsProps) {
  const [open, setOpen] = useState(false)
  const downloadUrl = getSubmissionDownloadUrl(url, fileName)
  const previewInModal = canPreviewAssignmentFileInModal(url, fileName)
  const previewUrl = getAssignmentFilePreviewUrl(url, fileName)
  const label = fileName ?? 'File preview'

  return (
    <div className="assign-file-actions">
      {previewInModal ? (
        <button
          type="button"
          className="assign-action-btn"
          style={{ padding: '5px 10px', fontSize: 11 }}
          onClick={() => setOpen(true)}
        >
          <Icon icon="ph:eye" width={13} />
          View
        </button>
      ) : (
        <a
          href={previewUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="assign-action-btn"
          style={{ padding: '5px 10px', fontSize: 11 }}
        >
          <Icon icon="ph:eye" width={13} />
          View
        </a>
      )}
      <a
        href={downloadUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="assign-action-btn"
        style={{ padding: '5px 10px', fontSize: 11 }}
        download={fileName ?? undefined}
      >
        <Icon icon="ph:download-simple" width={13} />
        Download
      </a>
      {previewInModal ? (
        <ImageLightbox src={previewUrl} alt={label} open={open} onClose={() => setOpen(false)} />
      ) : null}
    </div>
  )
}
