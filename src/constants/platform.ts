import { ROSARIO_MUNICIPALITY } from '@/constants/rosarioLocation'
import { VERIFICATION_FEE } from '@/constants/verification'
import packageJson from '../../package.json'

export const PLATFORM_LOCATION = ROSARIO_MUNICIPALITY
export const PLATFORM_VERIFICATION_FEE = VERIFICATION_FEE
export const PLATFORM_NAME = 'TutorHire'
export const PLATFORM_SUPPORT_EMAIL = 'tutorhiresupport@gmail.com'
export const PLATFORM_TAGLINE =
  'Connect with verified tutors in Rosario. Book sessions and learn on your schedule.'

export function formatPlatformVersion(version: string): string {
  return version.startsWith('v') ? version : `v${version}`
}

export const PLATFORM_VERSION = formatPlatformVersion(packageJson.version)
