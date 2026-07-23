import { Icon } from '@iconify/react'
import { useMemo, useState, type CSSProperties } from 'react'
import {
  ACHIEVEMENT_PREVIEW_COUNT,
  type AchievementItem,
} from '@/utils/progressData'

interface AchievementsBoardProps {
  achievements: AchievementItem[]
  unlockedCount: number
}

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

export function AchievementsBoard({ achievements, unlockedCount }: AchievementsBoardProps) {
  const [showAll, setShowAll] = useState(false)
  const total = achievements.length
  const pct = total > 0 ? Math.round((unlockedCount / total) * 100) : 0

  const visible = useMemo(
    () => (showAll ? achievements : achievements.slice(0, ACHIEVEMENT_PREVIEW_COUNT)),
    [achievements, showAll],
  )

  const nextLocked = achievements.find((item) => !item.unlocked)

  return (
    <div className="glass-card progress-section-card progress-panel progress-achieve-panel">
      <div className="progress-achieve-hero">
        <div className="progress-achieve-hero-copy">
          <span className="progress-achieve-kicker">
            <Icon icon="ph:trophy-fill" width={12} />
            Trophy case
          </span>
          <div className="progress-card-title" style={{ marginBottom: 4 }}>
            <span className="progress-card-title-group">
              <span className="progress-card-icon progress-card-icon--amber">
                <Icon icon="ph:medal" />
              </span>
              Achievements
            </span>
          </div>
          <p className="progress-achieve-tagline">
            {unlockedCount === 0
              ? 'Start unlocking badges as you learn, submit, and streak.'
              : nextLocked
                ? `Nice haul — next up: ${nextLocked.name}.`
                : 'Legend status unlocked. Absolute icon.'}
          </p>
        </div>

        <div className="progress-achieve-meter" aria-label={`${unlockedCount} of ${total} unlocked`}>
          <div
            className="progress-achieve-meter-ring"
            style={{ ['--achieve-pct' as string]: String(pct) }}
          >
            <div className="progress-achieve-meter-core">
              <strong>{unlockedCount}</strong>
              <span>/{total}</span>
            </div>
          </div>
          <span className="progress-unlock-count">{pct}% complete</span>
        </div>
      </div>

      <div className="progress-achieve-track" aria-hidden>
        <div className="progress-achieve-track-fill" style={{ width: `${pct}%` }} />
      </div>

      <div className="progress-achieve-grid">
        {visible.map((item, index) => (
          <article
            key={item.name}
            className={`progress-achievement-card tier-${item.tier}${item.unlocked ? ' unlocked' : ' locked'}`}
            style={
              {
                ['--achieve-accent' as string]: item.accent,
                ['--achieve-bg' as string]: item.bg,
                ['--achieve-delay' as string]: `${Math.min(index, 12) * 35}ms`,
              } as CSSProperties
            }
          >
            <span className="progress-achievement-tier">{tierLabel(item.tier)}</span>
            <div className="progress-achievement-seal" aria-hidden>
              <span className="progress-achievement-seal-glow" />
              <span className="progress-achievement-seal-ring" />
              <span className="progress-achievement-seal-face">
                <Icon icon={item.icon} className="progress-achievement-mark" width={26} />
              </span>
              {!item.unlocked && (
                <span className="progress-achievement-lock-badge">
                  <Icon icon="ph:lock-simple-fill" width={11} />
                </span>
              )}
            </div>
            <div className="progress-achievement-name">{item.name}</div>
            <p className="progress-achievement-desc">{item.desc}</p>
            {item.unlocked ? (
              <span className="progress-achievement-earned">
                <Icon icon="ph:sparkle-fill" width={11} />
                Earned
              </span>
            ) : (
              <span className="progress-achievement-locked-label">Locked</span>
            )}
          </article>
        ))}
      </div>

      {total > ACHIEVEMENT_PREVIEW_COUNT && (
        <button
          type="button"
          className="progress-achieve-more-btn"
          onClick={() => setShowAll((open) => !open)}
        >
          <Icon icon={showAll ? 'ph:caret-up' : 'ph:sparkle'} width={14} />
          {showAll
            ? 'Pack it up'
            : `See more badges (${total - ACHIEVEMENT_PREVIEW_COUNT} waiting)`}
        </button>
      )}
    </div>
  )
}
