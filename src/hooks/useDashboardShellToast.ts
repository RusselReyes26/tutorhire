import { useCallback, useContext } from 'react'
import { ParentShellContext } from '@/context/ParentShellContext'
import { StudentShellContext } from '@/context/StudentShellContext'
import { TutorShellContext } from '@/context/TutorShellContext'

export function useDashboardShellToast() {
  const studentCtx = useContext(StudentShellContext)
  const parentCtx = useContext(ParentShellContext)
  const tutorCtx = useContext(TutorShellContext)

  return useCallback(
    (message: string, icon = 'ph:check-circle-fill') => {
      if (studentCtx) {
        studentCtx.showToast(message, icon)
        return
      }
      if (parentCtx) {
        parentCtx.showToast(message, icon)
        return
      }
      if (tutorCtx) {
        tutorCtx.showToast(message, icon)
      }
    },
    [studentCtx, parentCtx, tutorCtx],
  )
}
