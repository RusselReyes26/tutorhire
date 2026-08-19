import { Icon } from '@iconify/react'
import { useEffect, useMemo, useState, type CSSProperties, type MouseEvent } from 'react'
import { ProgressRing } from '@/components/progress/ProgressRing'
import {
  ACHIEVEMENT_PREVIEW_COUNT,
  type AchievementItem,
} from '@/utils/progressData'

interface AchievementsBoardProps {
  achievements: AchievementItem[]
  unlockedCount: number
}

type BadgeFilter = 'all' | 'common' | 'rare' | 'epic' | 'locked'

function tierLabel(tier: AchievementItem['tier']): string {
  switch (tier) {
    case 'legend':
      return 'Legend'
    case 'blaze':
      return 'Epic'
    case 'glow':
      return 'Rare'
    default:
      return 'Common'
  }
}

function displayTier(tier: AchievementItem['tier']): 'common' | 'rare' | 'epic' | 'legend' {
  switch (tier) {
    case 'legend':
      return 'legend'
    case 'blaze':
      return 'epic'
    case 'glow':
      return 'rare'
    default:
      return 'common'
  }
}

function matchesFilter(item: AchievementItem, filter: BadgeFilter): boolean {
  if (filter === 'all') return true
  if (filter === 'locked') return !item.unlocked
  const tier = displayTier(item.tier)
  if (filter === 'epic') return tier === 'epic' || tier === 'legend'
  return tier === filter
}

function progressLabel(item: AchievementItem): string | null {
  if (
    item.unlocked ||
    item.progressCurrent == null ||
    item.progressTarget == null ||
    item.progressTarget <= 0
  ) {
    return null
  }
  return `${item.progressCurrent} / ${item.progressTarget}${
    item.progressUnit ? ` ${item.progressUnit}` : ''
  }`
}

export function AchievementsBoard({ achievements, unlockedCount }: AchievementsBoardProps) {
  const [filter, setFilter] = useState<BadgeFilter>('all')
  const [visibleCount, setVisibleCount] = useState(ACHIEVEMENT_PREVIEW_COUNT)
  const [tooltip, setTooltip] = useState<{
    item: AchievementItem
    x: number
    y: number
  } | null>(null)

  const total = achievements.length
  const pct = total > 0 ? Math.round((unlockedCount / total) * 100) : 0

  const tierCounts = useMemo(() => {
    let common = 0
    let rare = 0
    let epic = 0
    let locked = 0
    for (const item of achievements) {
      if (!item.unlocked) locked += 1
      const tier = displayTier(item.tier)
      if (tier === 'common') common += 1
      else if (tier === 'rare') rare += 1
      else epic += 1
    }
    const unlockedCommon = achievements.filter(
      (a) => a.unlocked && displayTier(a.tier) === 'common',
    ).length
    const unlockedRare = achievements.filter(
      (a) => a.unlocked && displayTier(a.tier) === 'rare',
    ).length
    const unlockedEpic = achievements.filter(
      (a) => a.unlocked && (displayTier(a.tier) === 'epic' || displayTier(a.tier) === 'legend'),
    ).length
    return { common, rare, epic, locked, unlockedCommon, unlockedRare, unlockedEpic }
  }, [achievements])

  const filtered = useMemo(
    () => achievements.filter((item) => matchesFilter(item, filter)),
    [achievements, filter],
  )

  const visible = filtered.slice(0, visibleCount)
  const remaining = Math.max(0, filtered.length - visibleCount)

  const nextUnlock = useMemo(() => {
    const withProgress = achievements.find(
      (item) =>
        !item.unlocked &&
        item.progressCurrent != null &&
        item.progressTarget != null &&
        item.progressCurrent > 0,
    )
    return withProgress ?? achievements.find((item) => !item.unlocked) ?? null
  }, [achievements])

  const nextProgressPct =
    nextUnlock?.progressCurrent != null &&
    nextUnlock.progressTarget != null &&
    nextUnlock.progressTarget > 0
      ? Math.min(100, Math.round((nextUnlock.progressCurrent / nextUnlock.progressTarget) * 100))
      : 0

  useEffect(() => {
    setVisibleCount(ACHIEVEMENT_PREVIEW_COUNT)
  }, [filter])

  function placeTooltip(event: MouseEvent, item: AchievementItem) {
    const pad = 16
    const width = 300
    const height = 140
    let x = event.clientX + pad
    let y = event.clientY + pad
    if (x + width > window.innerWidth - 8) x = event.clientX - width - pad
    if (y + height > window.innerHeight - 8) y = event.clientY - height - pad
    setTooltip({ item, x, y })
  }

  const filters: { id: BadgeFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: total },
    { id: 'common', label: 'Common', count: tierCounts.common },
    { id: 'rare', label: 'Rare', count: tierCounts.rare },
    { id: 'epic', label: 'Epic', count: tierCounts.epic },
    { id: 'locked', label: 'Locked', count: tierCounts.locked },
  ]

  return (
    <section className="progress-trophy-case progress-reveal" aria-label="Trophy case">
      <div className="progress-trophy-hero">
        <div className="progress-trophy-particles" aria-hidden>
          <span style={{ left: '15%', bottom: '20%', animationDelay: '0s' }} />
          <span style={{ left: '35%', bottom: '10%', animationDelay: '1.5s' }} />
          <span style={{ left: '60%', bottom: '30%', animationDelay: '3s' }} />
          <span style={{ left: '80%', bottom: '15%', animationDelay: '0.8s' }} />
          <span style={{ left: '50%', bottom: '5%', animationDelay: '4.2s' }} />
        </div>

        <div
          className="progress-trophy-ring-wrap"
          role="progressbar"
          aria-valuenow={unlockedCount}
          aria-valuemin={0}
          aria-valuemax={total}
          aria-label={`${unlockedCount} out of ${total} achievements unlocked`}
        >
          <ProgressRing
            percent={pct}
            size={168}
            strokeWidth={8}
            gradient
            gradientColors={['#f0a830', '#f5c563']}
            delay={200}
            living
            label={
              <div className="progress-trophy-ring-label">
                <div className="progress-trophy-ring-number">
                  {unlockedCount} <span>/ {total}</span>
                </div>
                <div className="progress-trophy-ring-caption">unlocked</div>
              </div>
            }
          />
        </div>

        <div className="progress-trophy-hero-info">
          <h3 className="progress-trophy-hero-title">Trophy Case</h3>
          <p className="progress-trophy-hero-copy">
            Complete sessions, maintain streaks, and hit milestones to earn badges. Each tier
            brings you closer to becoming a top learner.
          </p>
          <div className="progress-trophy-stats">
            <div className="progress-trophy-stat">
              <div className="progress-trophy-stat-value common">{tierCounts.unlockedCommon}</div>
              <div className="progress-trophy-stat-label">Common</div>
            </div>
            <div className="progress-trophy-stat">
              <div className="progress-trophy-stat-value rare">{tierCounts.unlockedRare}</div>
              <div className="progress-trophy-stat-label">Rare</div>
            </div>
            <div className="progress-trophy-stat">
              <div className="progress-trophy-stat-value epic">{tierCounts.unlockedEpic}</div>
              <div className="progress-trophy-stat-label">Epic</div>
            </div>
          </div>
        </div>
      </div>

      {nextUnlock && (
        <div className="progress-next-unlock">
          <div className="progress-next-unlock-icon" aria-hidden>
            <Icon icon={nextUnlock.icon} width={22} />
          </div>
          <div className="progress-next-unlock-info">
            <h4>Almost there — {nextUnlock.name}</h4>
            <p>{nextUnlock.desc}</p>
          </div>
          {nextUnlock.progressCurrent != null && nextUnlock.progressTarget != null ? (
            <div className="progress-next-unlock-progress">
              <div className="progress-next-unlock-bar" aria-hidden>
                <div
                  className="progress-next-unlock-bar-fill"
                  style={{ width: `${nextProgressPct}%` }}
                />
              </div>
              <div className="progress-next-unlock-text">
                <strong>
                  {nextUnlock.progressCurrent} / {nextUnlock.progressTarget}
                </strong>
                {nextUnlock.progressUnit ? ` ${nextUnlock.progressUnit}` : ''}
              </div>
            </div>
          ) : null}
        </div>
      )}

      <div className="progress-badge-filters" role="tablist" aria-label="Filter badges by tier">
        {filters.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={filter === tab.id}
            className={`progress-badge-filter${filter === tab.id ? ' active' : ''}`}
            onClick={() => setFilter(tab.id)}
          >
            {tab.label}
            <span className="progress-badge-filter-count">{tab.count}</span>
          </button>
        ))}
      </div>

      <div className="progress-badge-grid" role="list" aria-label="Achievement badges">
        {visible.length === 0 ? (
          <p className="progress-badge-empty">No badges in this category yet.</p>
        ) : (
          visible.map((item, index) => {
            const tier = displayTier(item.tier)
            const label = progressLabel(item)
            return (
              <article
                key={item.name}
                role="listitem"
                className={`progress-badge-card tier-${tier}${item.unlocked ? ' unlocked' : ' locked'}`}
                style={
                  {
                    ['--badge-delay' as string]: `${Math.min(index, 12) * 40}ms`,
                    ['--badge-float-delay' as string]: `${(index % 5) * 0.35}s`,
                    ['--achieve-accent' as string]: item.accent,
                    ['--achieve-bg' as string]: item.bg,
                  } as CSSProperties
                }
                onMouseEnter={
                  item.unlocked ? (event) => placeTooltip(event, item) : undefined
                }
                onMouseMove={
                  item.unlocked ? (event) => placeTooltip(event, item) : undefined
                }
                onMouseLeave={item.unlocked ? () => setTooltip(null) : undefined}
              >
                <span className="progress-badge-tier-tag">{tierLabel(item.tier)}</span>
                <div className="progress-badge-icon-wrap" aria-hidden>
                  <span className="progress-badge-icon-glow" />
                  <span className="progress-badge-icon-orbit" />
                  <Icon icon={item.icon} className="progress-badge-icon" width={26} />
                  {item.unlocked ? (
                    <span className="progress-badge-icon-sparkles" aria-hidden>
                      <i />
                      <i />
                      <i />
                    </span>
                  ) : null}
                </div>
                <div className="progress-badge-name">{item.name}</div>
                <p className="progress-badge-desc">{item.desc}</p>
                <div className="progress-badge-footer">
                  {item.unlocked ? (
                    <span className="progress-badge-status unlocked">
                      <span className="progress-badge-check">
                        <Icon icon="ph:check-bold" width={10} />
                      </span>
                      Unlocked
                    </span>
                  ) : (
                    <span className="progress-badge-status locked">
                      <Icon icon="ph:lock-simple-fill" width={11} />
                      {label ?? 'Locked'}
                    </span>
                  )}
                </div>
              </article>
            )
          })
        )}
      </div>

      {remaining > 0 && (
        <div className="progress-badge-see-more">
          <button
            type="button"
            className="progress-badge-see-more-btn"
            onClick={() => setVisibleCount((count) => count + ACHIEVEMENT_PREVIEW_COUNT)}
          >
            See more badges
            <span className="progress-badge-waiting">{remaining} waiting</span>
            <Icon icon="ph:arrow-down" width={12} />
          </button>
        </div>
      )}

      {tooltip && (
        <div
          className="progress-badge-tooltip show"
          style={{ left: tooltip.x, top: tooltip.y }}
          role="tooltip"
        >
          <div className="progress-badge-tooltip-name">{tooltip.item.name}</div>
          <div className="progress-badge-tooltip-desc">{tooltip.item.desc}</div>
          <div className="progress-badge-tooltip-meta">
            <span
              className={`progress-badge-tooltip-tier tier-${displayTier(tooltip.item.tier)}`}
            >
              {tierLabel(tooltip.item.tier)}
            </span>
            <span className="progress-badge-tooltip-earned">Earned</span>
          </div>
        </div>
      )}
    </section>
  )
}
