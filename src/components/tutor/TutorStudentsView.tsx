import { Icon } from '@iconify/react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { TutorStudentCard } from '@/components/tutor/TutorStudentCard'
import { TutorStudentDetailPanel } from '@/components/tutor/TutorStudentDetailPanel'
import { TutorHireRobot } from '@/components/tutorial/TutorHireRobot'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import {
  countTutorStudentStats,
  filterTutorStudents,
  type TutorStudentFilter,
  type TutorStudentSummary,
} from '@/utils/tutorStudentsDisplay'

const FILTERS: { id: TutorStudentFilter; label: string; icon: string; online?: boolean }[] = [
  { id: 'all', label: 'All', icon: 'ph:squares-four' },
  { id: 'online', label: 'Online', icon: 'ph:circle-fill', online: true },
  { id: 'math', label: 'Math', icon: 'ph:calculator' },
  { id: 'english', label: 'English', icon: 'ph:book-text' },
  { id: 'science', label: 'Science', icon: 'ph:flask' },
  { id: 'filipino', label: 'Filipino', icon: 'ph:book-open' },
]

interface TutorStudentsViewProps {
  tutorId: string
  students: TutorStudentSummary[]
  loading: boolean
  error: string
  searchQuery: string
  initialStudentId?: string | null
}

export function TutorStudentsView({
  tutorId,
  students,
  loading,
  error,
  searchQuery,
  initialStudentId = null,
}: TutorStudentsViewProps) {
  const [searchParams, setSearchParams] = useSearchParams()
  const [filter, setFilter] = useState<TutorStudentFilter>('all')
  const [sortAsc, setSortAsc] = useState(true)
  const [selectedId, setSelectedId] = useState<string | null>(initialStudentId)
  const [onlineIds, setOnlineIds] = useState<Set<string>>(() => new Set())

  useEffect(() => {
    setSelectedId(initialStudentId)
  }, [initialStudentId])

  const handleOnlineChange = useCallback((studentId: string, isOnline: boolean) => {
    setOnlineIds((prev) => {
      const next = new Set(prev)
      if (isOnline) next.add(studentId)
      else next.delete(studentId)
      if (next.size === prev.size && [...next].every((id) => prev.has(id))) return prev
      return next
    })
  }, [])

  const filteredStudents = useMemo(
    () =>
      filterTutorStudents(students, {
        filter,
        query: searchQuery,
        onlineIds,
        sortAsc,
      }),
    [students, filter, searchQuery, onlineIds, sortAsc],
  )

  const stats = useMemo(
    () => countTutorStudentStats(students, onlineIds),
    [students, onlineIds],
  )

  const selectedStudent = useMemo(
    () => students.find((student) => student.uid === selectedId) ?? null,
    [students, selectedId],
  )

  function syncStudentParam(studentId: string | null) {
    const next = new URLSearchParams(searchParams)
    if (studentId) next.set('student', studentId)
    else next.delete('student')
    setSearchParams(next, { replace: true })
  }

  function toggleSort() {
    setSortAsc((value) => !value)
  }

  function openDetail(studentId: string) {
    setSelectedId(studentId)
    syncStudentParam(studentId)
    window.requestAnimationFrame(() => {
      document.getElementById('tutorStudentDetail')?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      })
    })
  }

  function closeDetail() {
    setSelectedId(null)
    syncStudentParam(null)
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setSelectedId(null)
        const next = new URLSearchParams(searchParams)
        next.delete('student')
        setSearchParams(next, { replace: true })
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [searchParams, setSearchParams])

  useEffect(() => {
    if (selectedId && students.length > 0 && !students.some((student) => student.uid === selectedId)) {
      setSelectedId(null)
      const next = new URLSearchParams(searchParams)
      next.delete('student')
      setSearchParams(next, { replace: true })
    }
  }, [students, selectedId, searchParams, setSearchParams])

  return (
    <>
      <div className="tutor-stu-page-header">
        <div className="tutor-stu-page-header-copy">
          <div className="tutor-stu-breadcrumb">
            <span className="tutor-stu-breadcrumb-muted">Workspace</span>
            <Icon icon="ph:caret-right" width={10} style={{ color: 'var(--text-ghost)' }} />
            <span className="tutor-stu-breadcrumb-active">My Students</span>
          </div>
          <h1 className="tutor-page-title">My Students</h1>
          <p className="tutor-stu-subtitle">
            Manage your connected students, track progress, and request sessions
          </p>
        </div>
        <div className="tutor-stu-page-header-robot" aria-hidden>
          <TutorHireRobot className="tutorhire-robot--students" />
        </div>
      </div>

      <div className="tutor-stu-summary-grid">
        <div className="tutor-stu-summary-card">
          <div className="tutor-stu-summary-icon" style={{ background: 'rgba(6,182,212,0.1)' }}>
            <Icon icon="ph:users-three-fill" width={18} style={{ color: '#06b6d4' }} />
          </div>
          <div>
            <div className="tutor-stu-summary-value">{stats.total}</div>
            <div className="tutor-stu-summary-label">Total Students</div>
          </div>
        </div>

        <div className="tutor-stu-summary-card is-success">
          <div className="tutor-stu-summary-icon" style={{ background: 'rgba(16,185,129,0.1)' }}>
            <Icon icon="ph:circle-fill" width={18} style={{ color: 'var(--online-color, #10b981)' }} />
          </div>
          <div>
            <div className="tutor-stu-summary-value" style={{ color: 'var(--success-text, #10b981)' }}>
              {stats.online}
            </div>
            <div className="tutor-stu-summary-label" style={{ color: 'var(--success-text, #10b981)', opacity: 0.7 }}>
              Online Now
            </div>
          </div>
        </div>

        <div className="tutor-stu-summary-card">
          <div className="tutor-stu-summary-icon" style={{ background: 'rgba(139,92,246,0.1)' }}>
            <Icon icon="ph:user-plus-fill" width={18} style={{ color: '#8b5cf6' }} />
          </div>
          <div>
            <div className="tutor-stu-summary-value">{stats.newThisMonth}</div>
            <div className="tutor-stu-summary-label">New This Month</div>
          </div>
        </div>
      </div>

      <div className="tutor-stu-filter-row">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`tutor-stu-filter-chip${filter === item.id ? ' active' : ''}`}
            onClick={() => setFilter(item.id)}
          >
            <Icon
              icon={item.icon}
              width={item.online ? 10 : 12}
              style={item.online ? { color: 'var(--online-color, #10b981)' } : undefined}
            />
            {item.label}
          </button>
        ))}
        <div style={{ flex: 1 }} />
        <button type="button" className="tutor-stu-filter-chip" onClick={toggleSort}>
          <Icon icon="ph:sort-ascending" width={12} />
          {sortAsc ? 'Name A–Z' : 'Name Z–A'}
        </button>
      </div>

      {error && <div className="tutor-alert-error">{error}</div>}

      <TutorStudentDetailPanel
        tutorId={tutorId}
        student={selectedStudent}
        open={selectedStudent !== null}
        onClose={closeDetail}
      />

      {loading ? (
        <div style={{ padding: '48px 0', display: 'flex', justifyContent: 'center' }}>
          <LoadingSpinner />
        </div>
      ) : filteredStudents.length === 0 ? (
        <div className="tutor-stu-empty glass-card">
          {students.length === 0
            ? 'Students appear here after you have confirmed or completed sessions with them.'
            : 'No students match your search or filters.'}
        </div>
      ) : (
        <div className="tutor-stu-grid">
          {filteredStudents.map((student) => (
            <TutorStudentCard
              key={student.uid}
              tutorId={tutorId}
              student={student}
              selected={selectedId === student.uid}
              onSelect={() => openDetail(student.uid)}
              onOnlineChange={handleOnlineChange}
            />
          ))}
        </div>
      )}
    </>
  )
}
