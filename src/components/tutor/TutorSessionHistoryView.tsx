import { Icon } from '@iconify/react'
import { useEffect, useMemo, useState } from 'react'
import { TutorSessionDetailModal } from '@/components/tutor/TutorSessionDetailModal'
import { TutorSessionHistoryCard } from '@/components/tutor/TutorSessionHistoryCard'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { formatPeso } from '@/utils/tutorEarningsDisplay'
import {
  buildTutorSessionHistoryStats,
  filterTutorSessionHistory,
  getTutorSessionHistoryStudents,
  getTutorSessionHistorySubjects,
  groupTutorSessionHistoryByMonth,
  type TutorSessionHistoryFilterMode,
  type TutorSessionHistoryFilterStatus,
  type TutorSessionHistoryItem,
} from '@/utils/tutorSessionHistoryDisplay'

const INITIAL_VISIBLE = 12

interface TutorSessionHistoryViewProps {
  items: TutorSessionHistoryItem[]
  loading: boolean
  error: string
  searchQuery: string
}

export function TutorSessionHistoryView({
  items,
  loading,
  error,
  searchQuery,
}: TutorSessionHistoryViewProps) {
  const [studentId, setStudentId] = useState('all')
  const [subject, setSubject] = useState('all')
  const [mode, setMode] = useState<TutorSessionHistoryFilterMode>('all')
  const [status, setStatus] = useState<TutorSessionHistoryFilterStatus>('all')
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE)
  const [detailItem, setDetailItem] = useState<TutorSessionHistoryItem | null>(null)

  const stats = useMemo(() => buildTutorSessionHistoryStats(items), [items])
  const students = useMemo(() => getTutorSessionHistoryStudents(items), [items])
  const subjects = useMemo(() => getTutorSessionHistorySubjects(items), [items])

  const filtered = useMemo(
    () =>
      filterTutorSessionHistory(items, {
        studentId,
        subject,
        mode,
        status,
        query: searchQuery,
      }),
    [items, studentId, subject, mode, status, searchQuery],
  )

  const groups = useMemo(() => groupTutorSessionHistoryByMonth(filtered), [filtered])
  const visibleGroups = useMemo(() => {
    let remaining = visibleCount
    const result: typeof groups = []

    for (const group of groups) {
      if (remaining <= 0) break
      if (group.items.length <= remaining) {
        result.push(group)
        remaining -= group.items.length
      } else {
        result.push({ ...group, items: group.items.slice(0, remaining) })
        remaining = 0
      }
    }

    return result
  }, [groups, visibleCount])

  const visibleTotal = visibleGroups.reduce((sum, group) => sum + group.items.length, 0)

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE)
  }, [studentId, subject, mode, status, searchQuery])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setDetailItem(null)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <>
      <div className="tutor-sess-page-header">
        <div className="tutor-sess-breadcrumb">
          <span className="tutor-sess-breadcrumb-muted">Teaching</span>
          <Icon icon="ph:caret-right" width={10} style={{ color: 'var(--text-ghost)' }} />
          <span className="tutor-sess-breadcrumb-active">Session History</span>
        </div>
        <h1 className="tutor-page-title">Session History</h1>
        <p className="tutor-sess-subtitle">Complete log of all your tutoring sessions</p>
      </div>

      {error && <div className="tutor-alert-error">{error}</div>}

      {loading ? (
        <div style={{ padding: '48px 0', display: 'flex', justifyContent: 'center' }}>
          <LoadingSpinner />
        </div>
      ) : (
        <>
          <div className="tutor-sess-stats-grid">
            <div className="tutor-sess-stat-mini">
              <div className="tutor-sess-stat-icon" style={{ background: 'rgba(6,182,212,0.1)' }}>
                <Icon icon="ph:video-camera-fill" width={17} style={{ color: '#06b6d4' }} />
              </div>
              <div>
                <div className="tutor-sess-stat-value">{stats.totalSessions}</div>
                <div className="tutor-sess-stat-label">Total Sessions</div>
              </div>
            </div>

            <div className="tutor-sess-stat-mini">
              <div className="tutor-sess-stat-icon" style={{ background: 'rgba(139,92,246,0.1)' }}>
                <Icon icon="ph:clock-fill" width={17} style={{ color: '#8b5cf6' }} />
              </div>
              <div>
                <div className="tutor-sess-stat-value">
                  {stats.totalHours}
                  <span className="tutor-sess-stat-unit">hrs</span>
                </div>
                <div className="tutor-sess-stat-label">Total Hours</div>
              </div>
            </div>

            <div className="tutor-sess-stat-mini">
              <div className="tutor-sess-stat-icon" style={{ background: 'rgba(245,158,11,0.1)' }}>
                <Icon icon="ph:star-fill" width={17} style={{ color: '#f59e0b' }} />
              </div>
              <div>
                <div className="tutor-sess-stat-value">
                  {stats.avgRating !== null ? (
                    <>
                      {stats.avgRating}
                      <span className="tutor-sess-stat-unit">/5</span>
                    </>
                  ) : (
                    '—'
                  )}
                </div>
                <div className="tutor-sess-stat-label">Avg Rating</div>
              </div>
            </div>

            <div className="tutor-sess-stat-mini">
              <div className="tutor-sess-stat-icon" style={{ background: 'rgba(16,185,129,0.1)' }}>
                <Icon icon="ph:wallet-fill" width={17} style={{ color: 'var(--success-text)' }} />
              </div>
              <div>
                <div className="tutor-sess-stat-value" style={{ color: 'var(--success-text)' }}>
                  {formatPeso(stats.earned)}
                </div>
                <div className="tutor-sess-stat-label">Earned</div>
              </div>
            </div>

            <div className="tutor-sess-stat-mini">
              <div className="tutor-sess-stat-icon" style={{ background: 'rgba(244,63,94,0.1)' }}>
                <Icon icon="ph:x-circle-fill" width={17} style={{ color: 'var(--danger-text)' }} />
              </div>
              <div>
                <div className="tutor-sess-stat-value" style={{ color: 'var(--danger-text)' }}>
                  {stats.cancelled}
                </div>
                <div className="tutor-sess-stat-label">Cancelled</div>
              </div>
            </div>
          </div>

          <div className="tutor-sess-filter-row">
            <select
              className="tutor-sess-filter-select"
              value={studentId}
              onChange={(event) => setStudentId(event.target.value)}
            >
              <option value="all">All Students</option>
              {students.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.name}
                </option>
              ))}
            </select>

            <select
              className="tutor-sess-filter-select"
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
            >
              <option value="all">All Subjects</option>
              {subjects.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>

            <select
              className="tutor-sess-filter-select"
              value={mode}
              onChange={(event) => setMode(event.target.value as TutorSessionHistoryFilterMode)}
            >
              <option value="all">All Modes</option>
              <option value="online">Online</option>
              <option value="home">Home Visit</option>
            </select>

            <select
              className="tutor-sess-filter-select"
              value={status}
              onChange={(event) => setStatus(event.target.value as TutorSessionHistoryFilterStatus)}
            >
              <option value="all">All Status</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>

            <div style={{ flex: 1 }} />
            <span className="tutor-sess-result-count">
              Showing {filtered.length} session{filtered.length === 1 ? '' : 's'}
            </span>
          </div>

          {filtered.length === 0 ? (
            <div className="tutor-sess-empty glass-card">
              {items.length === 0
                ? 'Completed and cancelled sessions will appear here after you teach.'
                : 'No sessions match your filters.'}
            </div>
          ) : (
            <div>
              {visibleGroups.map((group) => (
                <div key={group.key}>
                  <div className="tutor-sess-date-divider">
                    <div className="tutor-sess-date-line" />
                    <div className="tutor-sess-date-text">{group.label}</div>
                    <div className="tutor-sess-date-line" />
                  </div>
                  {group.items.map((item) => (
                    <TutorSessionHistoryCard
                      key={item.id}
                      item={item}
                      onDetails={setDetailItem}
                    />
                  ))}
                </div>
              ))}

              {visibleTotal < filtered.length && (
                <div className="tutor-sess-load-more">
                  <button
                    type="button"
                    className="btn-ghost"
                    style={{ padding: '10px 24px' }}
                    onClick={() => setVisibleCount((count) => count + INITIAL_VISIBLE)}
                  >
                    <Icon icon="ph:clock-counter-clockwise" width={13} />
                    Load Earlier Sessions
                  </button>
                  <div style={{ fontSize: 10, color: 'var(--text-ghost)', marginTop: 8 }}>
                    Showing {visibleTotal} of {filtered.length} sessions
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      <TutorSessionDetailModal
        item={detailItem}
        open={detailItem !== null}
        onClose={() => setDetailItem(null)}
      />
    </>
  )
}
