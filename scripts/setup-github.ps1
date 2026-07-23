# One-time setup: push TutorHire to GitHub and add the automation secret.
# Run in PowerShell from the project root:
#   cd C:\Users\Acer\Desktop\tutorhire
#   .\scripts\setup-github.ps1 -FirebaseKeyPath "C:\Users\Acer\Downloads\tutorhire-98057-firebase-adminsdk-xxxxx.json"

param(
  [string]$RepoName = "tutorhire",
  [string]$FirebaseKeyPath = "",
  [switch]$SkipPush,
  [switch]$SkipAuth
)

$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent
Set-Location $root

function Ensure-Gh {
  if (-not (Get-Command gh -ErrorAction SilentlyContinue)) {
    Write-Host "Installing GitHub CLI..."
    winget install --id GitHub.cli -e --accept-source-agreements --accept-package-agreements
    $env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path", "User")
  }
}

Ensure-Gh

if (-not $SkipAuth) {
  $loggedIn = $false
  try {
    gh auth status *> $null
    if ($LASTEXITCODE -eq 0) { $loggedIn = $true }
  } catch {
    $loggedIn = $false
  }

  if (-not $loggedIn) {
    Write-Host ""
    Write-Host "Step 1: Log in to GitHub (browser will open)..." -ForegroundColor Cyan
    gh auth login -h github.com -p https -w
  }
} else {
  gh auth status *> $null
  if ($LASTEXITCODE -ne 0) {
    throw "Not logged in to GitHub. Run: gh auth login -h github.com -p https -w"
  }
}

$whoami = gh api user --jq .login
Write-Host "Logged in as: $whoami" -ForegroundColor Green

if (-not (Test-Path ".git")) {
  git init
  git branch -M main
}

if (-not (git rev-parse HEAD 2>$null)) {
  $env:GIT_AUTHOR_NAME = $whoami
  $env:GIT_COMMITTER_NAME = $whoami
  $env:GIT_AUTHOR_EMAIL = "$whoami@users.noreply.github.com"
  $env:GIT_COMMITTER_EMAIL = "$whoami@users.noreply.github.com"
  git add .
  git commit -m "Initial commit: TutorHire with GitHub Actions appointment automation."
}

if (-not $SkipPush) {
  Write-Host ""
  Write-Host "Step 2: Create GitHub repo and push..." -ForegroundColor Cyan
  $hasOrigin = (git remote) -contains "origin"
  if (-not $hasOrigin) {
    gh repo create $RepoName --public --source=. --remote=origin --push
  } else {
    git push -u origin main
  }
  Write-Host "Repo: https://github.com/$whoami/$RepoName" -ForegroundColor Green
}

if ($FirebaseKeyPath) {
  if (-not (Test-Path $FirebaseKeyPath)) {
    Write-Error "Firebase key file not found: $FirebaseKeyPath"
  }
  Write-Host ""
  Write-Host "Step 3: Adding FIREBASE_SERVICE_ACCOUNT secret..." -ForegroundColor Cyan
  $json = Get-Content -Raw -Path $FirebaseKeyPath
  $json | gh secret set FIREBASE_SERVICE_ACCOUNT --repo "$whoami/$RepoName"
  Write-Host "Secret saved." -ForegroundColor Green
} else {
  Write-Host ""
  Write-Host "Step 3: Add Firebase secret manually:" -ForegroundColor Yellow
  Write-Host "  gh secret set FIREBASE_SERVICE_ACCOUNT --repo $whoami/$RepoName < PATH\TO\your-firebase-key.json"
}

Write-Host ""
Write-Host "Step 4: Test the workflow at:" -ForegroundColor Cyan
Write-Host "  https://github.com/$whoami/$RepoName/actions/workflows/appointment-automation.yml"
Write-Host "  Click 'Run workflow'" -ForegroundColor Cyan
