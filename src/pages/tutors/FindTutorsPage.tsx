import { Icon } from '@iconify/react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { TutorCard } from '@/components/TutorCard'
import { TutorFiltersBar } from '@/components/TutorFiltersBar'
import { FindTutorsPolicyStrip } from '@/components/tutors/FindTutorsPolicyStrip'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { useAuth } from '@/context/AuthContext'
import { useDashboardShellToast } from '@/hooks/useDashboardShellToast'
import { listTutors } from '@/services/tutors'
import '@/styles/find-tutors.css'
import type { UiVariant } from '@/types/ui'
import { isElevatedVariant, shellPrefix } from '@/types/ui'
import { SUBJECTS } from '@/constants/tutors'
import type { MeetingPlace } from '@/constants/rosarioLocation'
import type { TutorFilters, TutorProfile } from '@/types/tutor'
import { tutorServesBarangay } from '@/utils/rosarioAddress'
import {
  excludeRejectedTutors,
  excludeSuspendedTutors,
  sortTutors,
  type TutorSortOption,
} from '@/utils/findTutors'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import { isTutorBookable } from '@/utils/verification'

const defaultFilters: TutorFilters = {
  search: '',
  subject: '',
  mode: 'all',
  barangay: '',
  meetingPlace: 'all',
  maxRate: null,
  verifiedOnly: false,
}

const SORT_OPTIONS: { value: 'recommended' | 'rating'; label: string; icon: string }[] = [
  { value: 'recommended', label: 'Recommended', icon: 'ph:sparkle' },
  { value: 'rating', label: 'Rating', icon: 'ph:star' },
]

function rateSortLabel(sort: TutorSortOption): string {
  if (sort === 'rate-low') return 'Lowest rate'
  if (sort === 'rate-high') return 'Highest rate'
  return 'Rate'
}

function rateSortIcon(sort: TutorSortOption): string {
  if (sort === 'rate-low') return 'ph:sort-ascending'
  if (sort === 'rate-high') return 'ph:sort-descending'
  return 'ph:arrows-down-up'
}

function filterTutors(tutors: TutorProfile[], filters: TutorFilters): TutorProfile[] {
  const search = filters.search.trim().toLowerCase()

  return tutors.filter((tutor) => {
    if (search) {
      const haystack =
        `${tutor.displayName} ${tutor.bio} ${tutor.subjects.join(' ')} ${tutor.location} ${(tutor.serviceBarangays ?? []).join(' ')}`.toLowerCase()
      if (!haystack.includes(search)) return false
    }
    if (filters.subject && !tutor.subjects.includes(filters.subject)) return false
    if (filters.mode !== 'all' && tutor.mode !== filters.mode && tutor.mode !== 'both') return false
    if (filters.barangay && !tutorServesBarangay(tutor, filters.barangay)) return false
    if (filters.meetingPlace !== 'all') {
      const offersHome = tutor.mode === 'home' || tutor.mode === 'both'
      if (!offersHome || !tutor.meetingPlaces.includes(filters.meetingPlace as MeetingPlace)) {
        return false
      }
    }
    if (filters.maxRate !== null && tutor.hourlyRate > filters.maxRate) return false
    if (filters.verifiedOnly && !isTutorBookable(tutor)) return false
    return true
  })
}

function resolveUiVariant(role: string | undefined): UiVariant {
  if (role === 'student') return 'student'
  if (role === 'parent') return 'parent'
  return 'default'
}

export function FindTutorsPage() {
  const { profile } = useAuth()
  const [searchParams] = useSearchParams()
  const [tutors, setTutors] = useState<TutorProfile[]>([])
  const [filters, setFilters] = useState<TutorFilters>(defaultFilters)
  const [sort, setSort] = useState<TutorSortOption>('recommended')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const showToast = useDashboardShellToast()

  const uiVariant = resolveUiVariant(profile?.role)
  const elevated = isElevatedVariant(uiVariant)
  const shell = shellPrefix(uiVariant)
  const dashboardPath = profile?.role === 'parent' ? '/parent' : '/student'

  useEffect(() => {
    const q = searchParams.get('search')
    const barangay = searchParams.get('barangay')
    setFilters((current) => ({
      ...current,
      ...(q ? { search: q } : {}),
      ...(barangay ? { barangay } : {}),
    }))
  }, [searchParams])

  useEffect(() => {
    listTutors()
      .then(setTutors)
      .catch((err) => setError(getFirebaseErrorMessage(err)))
      .finally(() => setLoading(false))
  }, [])

  const displayableTutors = useMemo(
    () => excludeSuspendedTutors(excludeRejectedTutors(tutors)),
    [tutors],
  )

  const subjectOptions = useMemo(() => {
    const curated = [...SUBJECTS]
    const curatedNorm = new Set(curated.map((s) => s.trim().toLowerCase()))
    const customByNorm = new Map<string, string>()

    for (const tutor of displayableTutors) {
      for (const s of tutor.subjects) {
        const norm = s.trim().toLowerCase()
        if (!norm) continue
        if (curatedNorm.has(norm)) continue
        if (!customByNorm.has(norm)) customByNorm.set(norm, s.trim())
      }
    }

    return [...curated, ...Array.from(customByNorm.values()).sort((a, b) => a.localeCompare(b))]
  }, [displayableTutors])
  const filteredTutors = useMemo(
    () => sortTutors(filterTutors(displayableTutors, filters), sort),
    [displayableTutors, filters, sort],
  )

  const hasActiveFilters =
    filters.search.trim() !== '' ||
    filters.subject !== '' ||
    filters.mode !== 'all' ||
    filters.barangay !== '' ||
    filters.meetingPlace !== 'all' ||
    filters.maxRate !== null ||
    filters.verifiedOnly

  function resetFilters() {
    setFilters(defaultFilters)
    setSort('recommended')
    showToast('Filters cleared', 'ph:funnel-simple')
  }

  function handleRateSortClick() {
    setSort((current) => {
      if (current === 'rate-low') return 'rate-high'
      if (current === 'rate-high') return 'rate-low'
      return 'rate-low'
    })
  }

  const rateSortActive = sort === 'rate-low' || sort === 'rate-high'

  if (elevated && shell) {
    return (
      <>
        <div className={`${shell}-page-header`}>
          <div className="find-tutors-breadcrumb">
            <Link to={dashboardPath} className="find-tutors-breadcrumb-muted">
              Dashboard
            </Link>
            <Icon icon="ph:caret-right" width={10} style={{ color: 'var(--text-ghost)' }} />
            <span className="find-tutors-breadcrumb-active">Find Tutors</span>
          </div>

          <div className="find-tutors-header-row">
            <div>
              <h1 className={`${shell}-page-title`}>Find a Tutor</h1>
              <p className="find-tutors-subtitle">
                <Icon icon="ph:shield-check-fill" width={14} style={{ color: '#10b981' }} />
                Only verified tutors can accept bookings
              </p>
            </div>
          </div>
        </div>

        <FindTutorsPolicyStrip variant="elevated" />

        <TutorFiltersBar
          filters={filters}
          onChange={setFilters}
          variant={uiVariant}
          subjectOptions={subjectOptions}
          onReset={resetFilters}
        />

        {!loading && !error && (
          <div className="find-tutors-toolbar">
            <p className="find-tutors-result-count">
              Showing <strong>{filteredTutors.length}</strong> tutor
              {filteredTutors.length === 1 ? '' : 's'}
              {hasActiveFilters && filteredTutors.length < displayableTutors.length && (
                <span className="find-tutors-result-note">
                  (filtered from {displayableTutors.length})
                </span>
              )}
            </p>
            <div className="find-tutors-sort-group" role="group" aria-label="Sort tutors">
              {SORT_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={`find-tutors-sort-btn${sort === option.value ? ' active' : ''}`}
                  onClick={() => setSort(option.value)}
                >
                  <Icon icon={option.icon} width={13} />
                  {option.label}
                </button>
              ))}
              <button
                type="button"
                className={`find-tutors-sort-btn${rateSortActive ? ' active' : ''}`}
                onClick={handleRateSortClick}
                aria-pressed={rateSortActive}
                aria-label={
                  sort === 'rate-low'
                    ? 'Sorted by lowest rate. Click to show highest rate first.'
                    : sort === 'rate-high'
                      ? 'Sorted by highest rate. Click to show lowest rate first.'
                      : 'Sort by rate. Click to show lowest rate first.'
                }
                title={
                  rateSortActive
                    ? 'Click again to reverse rate order'
                    : 'Sort by hourly rate'
                }
              >
                <Icon icon={rateSortIcon(sort)} width={13} />
                {rateSortLabel(sort)}
              </button>
            </div>
          </div>
        )}

        {loading && <LoadingSpinner label="Loading tutors..." size="sm" variant={uiVariant} />}

        {error && <div className={`${shell}-alert-error`}>{error}</div>}

        {!loading && !error && filteredTutors.length === 0 && (
          <div className="find-tutors-empty">
            <Icon icon="ph:magnifying-glass" className="find-tutors-empty-icon" />
            <p className="find-tutors-empty-title">No tutors found</p>
            <p className="find-tutors-empty-desc">
              Try adjusting your filters or search terms to discover more tutors in Rosario, Batangas.
            </p>
            <button
              type="button"
              className="find-tutors-reset-btn"
              style={{ marginTop: 20 }}
              onClick={resetFilters}
            >
              <Icon icon="ph:funnel-simple" width={14} />
              Clear All Filters
            </button>
          </div>
        )}

        {!loading && !error && filteredTutors.length > 0 && (
          <div className="find-tutors-grid">
            {filteredTutors.map((tutor) => (
              <TutorCard
                key={tutor.uid}
                tutor={tutor}
                detailPath={`/tutors/${tutor.uid}`}
                variant={uiVariant}
              />
            ))}
          </div>
        )}
      </>
    )
  }

  return (
    <>
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Find a tutor</h1>
        <p className="mt-2 max-w-2xl text-slate-600">
          Browse tutors by subject, mode, and rate. Only verified tutors can accept bookings.
        </p>
      </div>

      <FindTutorsPolicyStrip variant="default" />

      <TutorFiltersBar filters={filters} onChange={setFilters} variant={uiVariant} subjectOptions={subjectOptions} />

      <div className="mt-8">
        {loading && <LoadingSpinner label="Loading tutors..." size="sm" variant={uiVariant} />}
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {!loading && !error && filteredTutors.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <p className="font-semibold text-slate-800">No tutors found</p>
            <p className="mt-2 text-sm text-slate-600">
              Try changing your filters, or check back when tutors complete their profiles.
            </p>
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTutors.map((tutor) => (
            <TutorCard
              key={tutor.uid}
              tutor={tutor}
              detailPath={`/tutors/${tutor.uid}`}
              variant={uiVariant}
            />
          ))}
        </div>
      </div>
    </>
  )
}
