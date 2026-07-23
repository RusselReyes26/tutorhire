# Wipe TutorHire production data for fresh capstone testing.
# Keeps all Firestore users with role = "admin" and their Firebase Auth accounts.
#
# Prerequisites:
# 1. Firebase service account JSON (Firebase Console → Project settings → Service accounts → Generate new private key)
# 2. Cloudinary API Key + Secret (Dashboard → API Keys) for wiping tutorhire/* uploads
#
# Usage:
#   .\scripts\reset-platform.ps1 -ServiceAccountPath "C:\path\to\service-account.json"
#
param(
  [Parameter(Mandatory = $true)]
  [string]$ServiceAccountPath,

  [string]$CloudinaryApiKey = $env:CLOUDINARY_API_KEY,
  [string]$CloudinaryApiSecret = $env:CLOUDINARY_API_SECRET,
  [string]$CloudinaryCloudName = $env:CLOUDINARY_CLOUD_NAME,

  [switch]$SkipCloudinary
)

$ErrorActionPreference = 'Stop'

if (-not (Test-Path $ServiceAccountPath)) {
  throw "Service account file not found: $ServiceAccountPath"
}

if (-not $SkipCloudinary) {
  if (-not $CloudinaryApiKey -or -not $CloudinaryApiSecret -or -not $CloudinaryCloudName) {
    throw 'Set CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET, and CLOUDINARY_CLOUD_NAME, or pass -SkipCloudinary.'
  }
}

Write-Host ''
Write-Host 'WARNING: This will permanently delete production TutorHire data.' -ForegroundColor Red
Write-Host 'Project: tutorhire-98057' -ForegroundColor Yellow
Write-Host 'Keeps: all admin users (Firestore role=admin + Auth accounts)' -ForegroundColor Yellow
Write-Host 'Deletes: bookings, users, tutors, announcements, notifications, messages, reports, uploads, etc.' -ForegroundColor Yellow
Write-Host ''
$answer = Read-Host 'Type RESET to continue'

if ($answer -ne 'RESET') {
  Write-Host 'Cancelled.' -ForegroundColor Gray
  exit 0
}

$json = Get-Content -Raw -Path $ServiceAccountPath
$env:FIREBASE_SERVICE_ACCOUNT_JSON = $json
$env:CONFIRM_RESET = 'YES'
$env:FIREBASE_STORAGE_BUCKET = 'tutorhire-98057.firebasestorage.app'

if (-not $SkipCloudinary) {
  $env:CLOUDINARY_API_KEY = $CloudinaryApiKey
  $env:CLOUDINARY_API_SECRET = $CloudinaryApiSecret
  $env:CLOUDINARY_CLOUD_NAME = $CloudinaryCloudName
  $env:WIPE_CLOUDINARY = 'true'
} else {
  $env:WIPE_CLOUDINARY = 'false'
}

Push-Location (Join-Path $PSScriptRoot '..')
try {
  npm run reset-platform --prefix functions
} finally {
  Pop-Location
}
