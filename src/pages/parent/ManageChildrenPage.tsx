import { type FormEvent, useCallback, useEffect, useState } from 'react'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { PageHeader } from '@/components/ui/PageHeader'
import { useAuth } from '@/context/AuthContext'
import { shellClasses } from '@/types/ui'
import {
  getLinkedStudents,
  linkStudentByEmail,
  unlinkStudent,
  type LinkedStudent,
} from '@/services/parents'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'

export function ManageChildrenPage() {
  const { profile } = useAuth()
  const shell = shellClasses('parent')
  const [students, setStudents] = useState<LinkedStudent[]>([])
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const loadStudents = useCallback(async () => {
    if (!profile) return
    setLoading(true)
    try {
      setStudents(await getLinkedStudents(profile.uid))
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [profile])

  useEffect(() => {
    loadStudents()
  }, [loadStudents])

  async function handleLink(event: FormEvent) {
    event.preventDefault()
    if (!profile) return

    setSubmitting(true)
    setError('')
    setMessage('')

    try {
      const linked = await linkStudentByEmail(profile.uid, email)
      setStudents((current) =>
        [...current, linked].sort((a, b) => a.displayName.localeCompare(b.displayName)),
      )
      setEmail('')
      setMessage(`${linked.displayName} has been linked to your account.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : getFirebaseErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleUnlink(studentId: string, name: string) {
    if (!profile) return
    if (!window.confirm(`Remove ${name} from your linked students?`)) return

    setError('')
    try {
      await unlinkStudent(profile.uid, studentId)
      setStudents((current) => current.filter((s) => s.uid !== studentId))
      setMessage(`${name} has been unlinked.`)
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    }
  }

  return (
    <>
      <PageHeader
        title="My children"
        description="Link student accounts to book sessions and monitor progress."
        backTo="/parent"
        variant="parent"
      />

      <div className={shell.panel}>
        <h2 className="parent-detail-section-title">Link a student</h2>
        <p className="mt-2 text-sm" style={{ color: 'var(--text-muted)' }}>
          Enter the email your child used to register as a <strong>Student</strong> on TutorHire.
        </p>

        <form onSubmit={handleLink} className="mt-4 flex flex-wrap gap-3">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="student@email.com"
            className={`${shell.input} min-w-[220px] flex-1`}
          />
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Linking...' : 'Link student'}
          </button>
        </form>

        {error && <p className={`mt-3 ${shell.alertError}`}>{error}</p>}
        {message && <p className={`mt-3 ${shell.alertSuccess}`}>{message}</p>}
      </div>

      <div className="mt-6">
        <h3 className="parent-detail-section-title">Linked students</h3>

        {loading && <LoadingSpinner label="Loading..." size="sm" variant="parent" />}

        {!loading && students.length === 0 && (
          <div className="glass-card mt-4 p-8 text-center">
            <p style={{ color: 'var(--text-secondary)' }}>No students linked yet.</p>
            <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
              Link your child&apos;s account above to book sessions and track their progress.
            </p>
          </div>
        )}

        {students.length > 0 && (
          <ul className="mt-4 grid gap-3">
            {students.map((student) => (
              <li
                key={student.uid}
                className="glass-card flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div>
                  <p style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{student.displayName}</p>
                  <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{student.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleUnlink(student.uid, student.displayName)}
                  className="rounded-lg border border-red-400/40 px-3 py-1.5 text-sm font-medium text-red-400 hover:bg-red-500/10"
                >
                  Unlink
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}
