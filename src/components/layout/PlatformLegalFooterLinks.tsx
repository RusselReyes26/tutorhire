import { Link } from 'react-router-dom'
import { ABOUT_PATH, ABOUT_TITLE } from '@/constants/about'
import {
  PRIVACY_POLICY_PATH,
  PRIVACY_POLICY_TITLE,
  TERMS_OF_SERVICE_PATH,
  TERMS_OF_SERVICE_TITLE,
} from '@/constants/platformLegal'

interface PlatformLegalFooterLinksProps {
  className?: string
}

export function PlatformLegalFooterLinks({ className = '' }: PlatformLegalFooterLinksProps) {
  return (
    <>
      <Link to={ABOUT_PATH} className={className}>
        {ABOUT_TITLE}
      </Link>
      <Link to={TERMS_OF_SERVICE_PATH} className={className}>
        {TERMS_OF_SERVICE_TITLE}
      </Link>
      <Link to={PRIVACY_POLICY_PATH} className={className}>
        {PRIVACY_POLICY_TITLE}
      </Link>
    </>
  )
}
