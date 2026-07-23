import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { StudentShellProvider, useStudentShell, StudentToast } from '@/context/StudentShellContext'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { StudentFooter } from '@/layouts/student/StudentFooter'
import { StudentSidebar } from '@/layouts/student/StudentSidebar'
import { StudentTopbar } from '@/layouts/student/StudentTopbar'
import { PlatformTermsReacceptGate } from '@/components/legal/PlatformTermsReacceptGate'
import { studentEligibilitySetupComplete } from '@/services/studentSafety'
import { syncStudentGuardianFields } from '@/services/students'
import { useWorkplaceTutorial } from '@/hooks/useWorkplaceTutorial'
import '@/styles/student-shell.css'
import { WorkplaceTutorialModal } from '@/components/tutorial/WorkplaceTutorialModal'

export function StudentDashboardLayout() {
  return (
    <StudentShellProvider>
      <StudentShellInner />
    </StudentShellProvider>
  )
}

function StudentShellInner() {
  const { profile } = useAuth()
  const { theme, sidebarCollapsed, settings, settingsReady, setMobileSidebarOpen } = useStudentShell()
  const location = useLocation()
  const navigate = useNavigate()
  const [eligibilityReady, setEligibilityReady] = useState(false)
  const [eligibilityComplete, setEligibilityComplete] = useState(false)
  const isDashboardHome =
    location.pathname === '/student' || location.pathname === '/student/'
  const isMessagesPage = location.pathname.startsWith('/messages')

  const { open: tutorialOpen, finishTutorial } = useWorkplaceTutorial(
    eligibilityReady && eligibilityComplete && isDashboardHome,
  )

  useEffect(() => {
    setMobileSidebarOpen(false)
  }, [location.pathname, setMobileSidebarOpen])

  useEffect(() => {
    if (!profile || profile.role !== 'student') {
      setEligibilityReady(true)
      setEligibilityComplete(true)
      return
    }

    let cancelled = false
    void (async () => {
      await syncStudentGuardianFields(profile.uid).catch(() => {})
      const complete = await studentEligibilitySetupComplete(profile.uid)
      if (cancelled) return

      setEligibilityComplete(complete)

      if (!complete) {
        navigate('/student/eligibility-setup', { replace: true })
      }

      setEligibilityReady(true)
    })()

    return () => {
      cancelled = true
    }
  }, [profile, navigate])

  async function dismissTutorial() {
    await finishTutorial()
  }

  if (!profile) return null
  if (!settingsReady || !eligibilityReady) {
    return (
      <div className="student-shell" data-theme={theme}>
        <LoadingSpinner label="Loading..." variant="student" />
      </div>
    )
  }

  return (
    <div
      className={`student-shell${sidebarCollapsed ? ' sidebar-collapsed' : ''}`}
      data-theme={theme}
      data-student-font-size={settings.fontSize}
    >
      <div className="ambient-glow" aria-hidden />
      <div className="ambient-glow-2" aria-hidden />

      <StudentSidebar />

      <div className="student-main-wrap">
        <StudentTopbar />
        <main
          className={
            isMessagesPage
              ? 'elevated-messages-page'
              : isDashboardHome
                ? 'student-dashboard-page'
                : 'student-subpage'
          }
        >
          <PlatformTermsReacceptGate>
            <Outlet />
          </PlatformTermsReacceptGate>
        </main>
        {!isMessagesPage && <StudentFooter />}
      </div>
      <StudentToast />

      <WorkplaceTutorialModal
        open={tutorialOpen}
        variant="welcome"
        eyebrow="Welcome aboard"
        title="Glad you’re here!"
        subtitle="Your student dashboard is ready. Follow these quick steps to set up your profile and book your first session."
        steps={[
          { icon: 'ph:user-circle', text: 'Complete your student profile.' },
          { icon: 'ph:magnifying-glass', text: 'Find tutors and request a booking.' },
          { icon: 'ph:chat-circle-dots', text: 'Use Messages to coordinate before your session.' },
        ]}
        onSkip={dismissTutorial}
        actions={[
          {
            label: 'Complete profile',
            icon: 'ph:user-circle',
            variant: 'secondary',
            onClick: async () => {
              await dismissTutorial()
              navigate('/student/profile')
            },
          },
          {
            label: 'Find tutors',
            icon: 'ph:magnifying-glass',
            variant: 'primary',
            onClick: async () => {
              await dismissTutorial()
              navigate('/tutors')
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
