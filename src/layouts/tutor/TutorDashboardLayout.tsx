import { useEffect } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { TutorShellProvider, useTutorShell, TutorToast } from '@/context/TutorShellContext'
import { TutorFooter } from '@/layouts/tutor/TutorFooter'
import { TutorSidebar } from '@/layouts/tutor/TutorSidebar'
import { TutorTopbar } from '@/layouts/tutor/TutorTopbar'
import { PlatformTermsReacceptGate } from '@/components/legal/PlatformTermsReacceptGate'
import { WorkplaceTutorialModal } from '@/components/tutorial/WorkplaceTutorialModal'
import { useWorkplaceTutorial } from '@/hooks/useWorkplaceTutorial'
import '@/styles/tutor-shell.css'

export function TutorDashboardLayout() {
  return (
    <TutorShellProvider>
      <TutorShellInner />
    </TutorShellProvider>
  )
}

function TutorShellInner() {
  const { profile, logOut } = useAuth()
  const { theme, sidebarCollapsed, setMobileSidebarOpen } = useTutorShell()
  const location = useLocation()
  const navigate = useNavigate()
  const isDashboardHome =
    location.pathname === '/tutor' || location.pathname === '/tutor/'
  const isMessagesPage = location.pathname.startsWith('/messages')

  const { open: tutorialOpen, finishTutorial } = useWorkplaceTutorial(isDashboardHome)

  useEffect(() => {
    setMobileSidebarOpen(false)
  }, [location.pathname, setMobileSidebarOpen])

  async function dismissTutorial() {
    await finishTutorial()
  }

  if (!profile) return null

  return (
    <div
      className={`tutor-shell${sidebarCollapsed ? ' sidebar-collapsed' : ''}`}
      data-theme={theme}
    >
      <div className="ambient-glow" aria-hidden />
      <div className="ambient-glow-2" aria-hidden />

      <TutorSidebar displayName={profile.displayName} onLogOut={() => logOut()} />

      <div className="tutor-main-wrap">
        <TutorTopbar />
        <main
          className={
            isMessagesPage
              ? 'elevated-messages-page'
              : isDashboardHome
                ? 'tutor-dashboard-page'
                : 'tutor-subpage'
          }
        >
          <PlatformTermsReacceptGate>
            <Outlet />
          </PlatformTermsReacceptGate>
        </main>
        {!isMessagesPage && <TutorFooter />}
      </div>
      <TutorToast />

      <WorkplaceTutorialModal
        open={tutorialOpen}
        variant="welcome"
        eyebrow="Welcome aboard"
        title="Glad you’re here!"
        subtitle="Your tutor dashboard is ready. Follow these quick steps to finish setup and start accepting bookings."
        steps={[
          {
            icon: 'ph:user-circle',
            text: 'Complete your tutor profile (subjects, rate, availability).',
          },
          { icon: 'ph:shield-check', text: 'Submit verification so students can book you.' },
          { icon: 'ph:calendar-check', text: 'Accept booking requests and manage sessions.' },
        ]}
        onSkip={dismissTutorial}
        actions={[
          {
            label: 'My profile',
            icon: 'ph:user-circle',
            variant: 'secondary',
            onClick: async () => {
              await dismissTutorial()
              navigate('/tutor/profile?mode=edit')
            },
          },
          {
            label: 'Verification',
            icon: 'ph:shield-check-fill',
            variant: 'primary',
            onClick: async () => {
              await dismissTutorial()
              navigate('/tutor/verification')
            },
          },
          {
            label: 'Done',
            icon: 'ph:check',
            variant: 'ghost',
            onClick: dismissTutorial,
          },
        ]}
      />
    </div>
  )
}
