import { useEffect } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { ParentShellProvider, useParentShell, ParentToast } from '@/context/ParentShellContext'
import { ParentFooter } from '@/layouts/parent/ParentFooter'
import { ParentSidebar } from '@/layouts/parent/ParentSidebar'
import { ParentTopbar } from '@/layouts/parent/ParentTopbar'
import { PlatformTermsReacceptGate } from '@/components/legal/PlatformTermsReacceptGate'
import { useWorkplaceTutorial } from '@/hooks/useWorkplaceTutorial'
import { WorkplaceTutorialModal } from '@/components/tutorial/WorkplaceTutorialModal'
import '@/styles/parent-shell.css'

export function ParentDashboardLayout() {
  return (
    <ParentShellProvider>
      <ParentShellInner />
    </ParentShellProvider>
  )
}

function ParentShellInner() {
  const { profile, logOut } = useAuth()
  const { theme, sidebarCollapsed, setMobileSidebarOpen } = useParentShell()
  const location = useLocation()
  const navigate = useNavigate()
  const isDashboardHome =
    location.pathname === '/parent' || location.pathname === '/parent/'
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
      className={`parent-shell${sidebarCollapsed ? ' sidebar-collapsed' : ''}`}
      data-theme={theme}
    >
      <div className="ambient-glow" aria-hidden />
      <div className="ambient-glow-2" aria-hidden />

      <ParentSidebar
        displayName={profile.displayName}
        photoURL={profile.photoURL}
        onLogOut={() => logOut()}
      />

      <div className="parent-main-wrap">
        <ParentTopbar />
        <main
          className={
            isMessagesPage
              ? 'elevated-messages-page'
              : isDashboardHome
                ? 'parent-dashboard-page'
                : 'parent-subpage'
          }
        >
          <PlatformTermsReacceptGate>
            <Outlet />
          </PlatformTermsReacceptGate>
        </main>
        {!isMessagesPage && <ParentFooter />}
      </div>
      <ParentToast />

      <WorkplaceTutorialModal
        open={tutorialOpen}
        variant="welcome"
        eyebrow="Welcome aboard"
        title="Glad you’re here!"
        subtitle="Your parent dashboard is ready. Follow these quick steps to verify your account and link your children."
        steps={[
          { icon: 'ph:shield-check', text: 'Complete parent verification (upload your ID).' },
          { icon: 'ph:users-three', text: 'Link your children’s student accounts.' },
          {
            icon: 'ph:calendar-plus',
            text: 'After they confirm the link, book tutors on their behalf.',
          },
        ]}
        onSkip={dismissTutorial}
        actions={[
          {
            label: 'Parent verification',
            icon: 'ph:shield-check',
            variant: 'secondary',
            onClick: async () => {
              await dismissTutorial()
              navigate('/parent/verification')
            },
          },
          {
            label: 'My children',
            icon: 'ph:users-three',
            variant: 'primary',
            onClick: async () => {
              await dismissTutorial()
              navigate('/parent/children')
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
