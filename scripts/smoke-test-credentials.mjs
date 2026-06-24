/**
 * Smoke tests for tutor credential business rules (no Firebase).
 * Run: node scripts/smoke-test-credentials.mjs
 */

const MAX_TUTOR_CREDENTIALS = 5

function countActiveCredentials(credentials) {
  return credentials.filter((c) => c.status === 'pending' || c.status === 'approved').length
}

function canSubmitMoreCredentials(credentials) {
  return countActiveCredentials(credentials) < MAX_TUTOR_CREDENTIALS
}

function getApprovedCredentials(credentials) {
  return credentials.filter((c) => c.status === 'approved')
}

function isCredentialImage(mimeType) {
  return mimeType === 'image/jpeg' || mimeType === 'image/png'
}

function getSubmissionDownloadUrl(url, fileName) {
  if (!url.includes('res.cloudinary.com') || !url.includes('/upload/')) {
    return url
  }
  const downloadName = fileName ?? url.split('/').pop()?.split('?')[0] ?? 'download'
  const flag = `fl_attachment:${encodeURIComponent(downloadName)}`
  return url.replace('/upload/', `/upload/${flag}/`)
}

function validateCredentialFile(file) {
  const MAX = 10 * 1024 * 1024
  const TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png'])
  if (file.size > MAX) return 'File must be 10 MB or smaller.'
  if (!TYPES.has(file.type)) return 'Allowed types: PDF, JPG, or PNG.'
  return null
}

function assert(condition, message) {
  if (!condition) throw new Error(`FAIL: ${message}`)
}

function mockFile(name, type, sizeBytes) {
  return { name, type, size: sizeBytes }
}

let passed = 0

function test(name, fn) {
  try {
    fn()
    passed++
    console.log(`  ✓ ${name}`)
  } catch (err) {
    console.error(`  ✗ ${name}`)
    console.error(`    ${err.message}`)
    process.exitCode = 1
  }
}

console.log('Tutor credentials smoke tests\n')

test('rejected credentials do not count toward max', () => {
  const creds = [
    { status: 'approved' },
    { status: 'pending' },
    { status: 'rejected' },
    { status: 'rejected' },
    { status: 'rejected' },
  ]
  assert(countActiveCredentials(creds) === 2, `expected 2, got ${countActiveCredentials(creds)}`)
  assert(canSubmitMoreCredentials(creds), 'should allow more when only 2 active')
})

test('blocks submit at 5 pending+approved', () => {
  const creds = Array.from({ length: 5 }, () => ({ status: 'pending' }))
  assert(countActiveCredentials(creds) === 5, 'count should be 5')
  assert(!canSubmitMoreCredentials(creds), 'should block at max')
})

test('allows submit after rejection frees a slot', () => {
  const creds = [
    ...Array.from({ length: 4 }, () => ({ status: 'approved' })),
    { status: 'rejected' },
  ]
  assert(countActiveCredentials(creds) === 4, 'rejected should not count')
  assert(canSubmitMoreCredentials(creds), 'slot available via rejection not counting')
})

test('getApprovedCredentials filters correctly', () => {
  const creds = [
    { id: 'a', status: 'approved' },
    { id: 'b', status: 'pending' },
    { id: 'c', status: 'rejected' },
  ]
  const approved = getApprovedCredentials(creds)
  assert(approved.length === 1 && approved[0].id === 'a', 'only approved returned')
})

test('isCredentialImage for jpg/png only', () => {
  assert(isCredentialImage('image/jpeg'), 'jpeg')
  assert(isCredentialImage('image/png'), 'png')
  assert(!isCredentialImage('application/pdf'), 'pdf not image')
})

test('validateCredentialFile accepts pdf/jpg/png under 10MB', () => {
  assert(validateCredentialFile(mockFile('cert.pdf', 'application/pdf', 1024)) === null)
  assert(validateCredentialFile(mockFile('cert.jpg', 'image/jpeg', 1024)) === null)
  assert(validateCredentialFile(mockFile('cert.png', 'image/png', 1024)) === null)
})

test('validateCredentialFile rejects oversize and wrong type', () => {
  assert(
    validateCredentialFile(mockFile('big.pdf', 'application/pdf', 11 * 1024 * 1024)) !== null,
    'oversize',
  )
  assert(
    validateCredentialFile(mockFile('doc.docx', 'application/msword', 1024)) !== null,
    'word doc',
  )
})

test('getSubmissionDownloadUrl adds Cloudinary attachment flag', () => {
  const url = 'https://res.cloudinary.com/demo/image/upload/v1/sample.jpg'
  const out = getSubmissionDownloadUrl(url, 'my-cert.jpg')
  assert(out.includes('fl_attachment'), 'attachment flag missing')
  assert(out.includes('my-cert.jpg'), 'filename in flag')
})

test('getSubmissionDownloadUrl passes through non-Cloudinary URLs', () => {
  const url = 'https://example.com/file.pdf'
  assert(getSubmissionDownloadUrl(url) === url, 'unchanged')
})

test('public view rule: credentials only for verified + logged-in student/parent', () => {
  function canViewCredentials(profile, tutorVerified) {
    return !!profile && (profile.role === 'student' || profile.role === 'parent') && tutorVerified
  }
  assert(!canViewCredentials(null, true), 'logged out')
  assert(!canViewCredentials({ role: 'tutor' }, true), 'tutor role')
  assert(!canViewCredentials({ role: 'student' }, false), 'unverified tutor')
  assert(canViewCredentials({ role: 'student' }, true), 'student + verified')
  assert(canViewCredentials({ role: 'parent' }, true), 'parent + verified')
})

console.log(`\n${passed} tests passed`)
