import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { CatchAllRedirect } from '@/components/CatchAllRedirect'
import { AuthProvider } from '@/context/AuthContext'
import { PresenceProvider } from '@/context/PresenceProvider'
import { ParentDashboardLayout } from '@/layouts/parent/ParentDashboardLayout'
import { AdminDashboardLayout } from '@/layouts/admin/AdminDashboardLayout'
import { AdaptiveDashboardRouteLayout } from '@/layouts/student/AdaptiveDashboardRouteLayout'
import { TutorDashboardLayout } from '@/layouts/tutor/TutorDashboardLayout'
import { StudentDashboardLayout } from '@/layouts/student/StudentDashboardLayout'
import { AboutPage } from '@/pages/AboutPage'
import { LandingPage } from '@/pages/LandingPage'
import { LoginPage } from '@/pages/LoginPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { ParentAppointmentsPage } from '@/pages/parent/ParentAppointmentsPage'
import { StudentAppointmentsPage } from '@/pages/student/StudentAppointmentsPage'
import { MyAppointmentsPage } from '@/pages/appointments/MyAppointmentsPage'
import { AdminDashboard } from '@/pages/admin/AdminDashboard'
import { ParentDashboard } from '@/pages/parent/ParentDashboard'
import { ManageChildrenPage } from '@/pages/parent/ManageChildrenPage'
import { ParentAssignmentsPage } from '@/pages/parent/ParentAssignmentsPage'
import { ParentSettingsPage } from '@/pages/parent/ParentSettingsPage'
import { ParentBillingPage } from '@/pages/parent/ParentBillingPage'
import { ParentProgressPage } from '@/pages/parent/ParentProgressPage'
import { ParentVerificationPage } from '@/pages/parent/ParentVerificationPage'
import { ParentHelpPage } from '@/pages/parent/ParentHelpPage'
import { StudentDashboard } from '@/pages/student/StudentDashboard'
import { TutorDashboard } from '@/pages/tutor/TutorDashboard'
import { TutorProfilePage } from '@/pages/tutor/TutorProfilePage'
import { TutorVerificationPage } from '@/pages/tutor/TutorVerificationPage'
import { TutorVerificationTermsPage } from '@/pages/tutor/TutorVerificationTermsPage'
import { FindTutorsPage } from '@/pages/tutors/FindTutorsPage'
import { TutorDetailPage } from '@/pages/tutors/TutorDetailPage'
import { MessagesPage } from '@/pages/messages/MessagesPage'
import { TutorAssignmentsPage } from '@/pages/tutor/TutorAssignmentsPage'
import { TutorStudentsPage } from '@/pages/tutor/TutorStudentsPage'
import { TutorStudentProfilePage } from '@/pages/tutor/TutorStudentProfilePage'
import { TutorEarningsPage } from '@/pages/tutor/TutorEarningsPage'
import { TutorSessionHistoryPage } from '@/pages/tutor/TutorSessionHistoryPage'
import { TutorSettingsPage } from '@/pages/tutor/TutorSettingsPage'
import { TutorHelpPage } from '@/pages/tutor/TutorHelpPage'
import { StudentAssignmentsPage } from '@/pages/student/StudentAssignmentsPage'
import { StudentProgressPage } from '@/pages/student/StudentProgressPage'
import { StudentSessionsPage } from '@/pages/student/StudentSessionsPage'
import { StudentProfilePage } from '@/pages/student/StudentProfilePage'
import { StudentSettingsPage } from '@/pages/student/StudentSettingsPage'
import { StudentHelpPage } from '@/pages/student/StudentHelpPage'
import { AssignmentDetailPage } from '@/pages/assignments/AssignmentDetailPage'
import { VideoSessionPage } from '@/pages/session/VideoSessionPage'
import { BookingPaymentTermsPage } from '@/pages/legal/BookingPaymentTermsPage'
import { AccountSuspensionPolicyPage } from '@/pages/legal/AccountSuspensionPolicyPage'
import { StudentEligibilityPolicyPage } from '@/pages/legal/StudentEligibilityPolicyPage'
import { TermsOfServicePage } from '@/pages/legal/TermsOfServicePage'
import { PrivacyPolicyPage } from '@/pages/legal/PrivacyPolicyPage'
import { ParentVerificationTermsPage } from '@/pages/legal/ParentVerificationTermsPage'
import { ReviewsRatingsPolicyPage } from '@/pages/legal/ReviewsRatingsPolicyPage'
import { SessionSafetyPolicyPage } from '@/pages/legal/SessionSafetyPolicyPage'
import { StudentEligibilitySetupPage } from '@/pages/student/StudentEligibilitySetupPage'
import { ABOUT_PATH } from '@/constants/about'
import { ACCOUNT_SUSPENSION_POLICY_PATH } from '@/constants/accountSuspensionPolicy'
import { PARENT_VERIFICATION_TERMS_PATH } from '@/constants/parentVerificationTerms'
import { REVIEWS_RATINGS_POLICY_PATH } from '@/constants/reviewsRatingsPolicy'
import { SESSION_SAFETY_POLICY_PATH } from '@/constants/sessionSafetyPolicy'
import { STUDENT_ELIGIBILITY_PATH } from '@/constants/studentEligibility'
import { PRIVACY_POLICY_PATH, TERMS_OF_SERVICE_PATH } from '@/constants/platformLegal'
import '@/styles/policy-surfaces.css'

function App() {
  return (
    <AuthProvider>
      <PresenceProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path={ABOUT_PATH} element={<AboutPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/booking-payment-terms" element={<BookingPaymentTermsPage />} />
          <Route path={TERMS_OF_SERVICE_PATH} element={<TermsOfServicePage />} />
          <Route path={PRIVACY_POLICY_PATH} element={<PrivacyPolicyPage />} />
          <Route path={ACCOUNT_SUSPENSION_POLICY_PATH} element={<AccountSuspensionPolicyPage />} />
          <Route path={STUDENT_ELIGIBILITY_PATH} element={<StudentEligibilityPolicyPage />} />
          <Route path={SESSION_SAFETY_POLICY_PATH} element={<SessionSafetyPolicyPage />} />
          <Route path={REVIEWS_RATINGS_POLICY_PATH} element={<ReviewsRatingsPolicyPage />} />
          <Route path={PARENT_VERIFICATION_TERMS_PATH} element={<ParentVerificationTermsPage />} />

          <Route element={<ProtectedRoute allowedRoles={['student']} />}>
            <Route path="/student/eligibility-setup" element={<StudentEligibilitySetupPage />} />
            <Route path="/student" element={<StudentDashboardLayout />}>
              <Route index element={<StudentDashboard />} />
              <Route path="appointments" element={<StudentAppointmentsPage />} />
              <Route path="assignments" element={<StudentAssignmentsPage />} />
              <Route path="assignments/:assignmentId" element={<AssignmentDetailPage />} />
              <Route path="progress" element={<StudentProgressPage />} />
              <Route path="sessions" element={<StudentSessionsPage />} />
              <Route path="profile" element={<StudentProfilePage />} />
              <Route path="settings" element={<StudentSettingsPage />} />
              <Route path="help" element={<StudentHelpPage />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={['parent']} />}>
            <Route path="/parent" element={<ParentDashboardLayout />}>
              <Route index element={<ParentDashboard />} />
              <Route path="children" element={<ManageChildrenPage />} />
              <Route path="appointments" element={<ParentAppointmentsPage />} />
              <Route path="assignments" element={<ParentAssignmentsPage />} />
              <Route path="assignments/:assignmentId" element={<AssignmentDetailPage />} />
              <Route path="progress" element={<ParentProgressPage />} />
              <Route path="billing" element={<ParentBillingPage />} />
              <Route path="verification" element={<ParentVerificationPage />} />
              <Route path="settings" element={<ParentSettingsPage />} />
              <Route path="help" element={<ParentHelpPage />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={['tutor']} />}>
            <Route element={<TutorDashboardLayout />}>
              <Route path="/tutor" element={<TutorDashboard />} />
              <Route path="/tutor/profile" element={<TutorProfilePage />} />
              <Route path="/tutor/verification" element={<TutorVerificationPage />} />
              <Route path="/tutor/verification/terms" element={<TutorVerificationTermsPage />} />
              <Route path="/tutor/appointments" element={<MyAppointmentsPage />} />
              <Route path="/tutor/assignments" element={<TutorAssignmentsPage />} />
              <Route path="/tutor/assignments/:assignmentId" element={<AssignmentDetailPage />} />
              <Route path="/tutor/students" element={<TutorStudentsPage />} />
              <Route path="/tutor/students/:studentId" element={<TutorStudentProfilePage />} />
              <Route path="/tutor/earnings" element={<TutorEarningsPage />} />
              <Route path="/tutor/sessions" element={<TutorSessionHistoryPage />} />
              <Route path="/tutor/settings" element={<TutorSettingsPage />} />
              <Route path="/tutor/help" element={<TutorHelpPage />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route element={<AdminDashboardLayout />}>
              <Route path="/admin" element={<AdminDashboard />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={['student', 'parent']} />}>
            <Route element={<AdaptiveDashboardRouteLayout />}>
              <Route path="/tutors" element={<FindTutorsPage />} />
            </Route>
          </Route>

          {/* Public tutor profile: learners book here; tutors may preview their own. */}
          <Route element={<ProtectedRoute allowedRoles={['student', 'parent', 'tutor']} />}>
            <Route element={<AdaptiveDashboardRouteLayout />}>
              <Route path="/tutors/:tutorId" element={<TutorDetailPage />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={['student', 'parent', 'tutor']} />}>
            <Route element={<AdaptiveDashboardRouteLayout />}>
              <Route path="/messages" element={<MessagesPage />} />
              <Route path="/messages/:conversationId" element={<MessagesPage />} />
            </Route>
            <Route path="/session/:appointmentId" element={<VideoSessionPage />} />
          </Route>

          <Route path="*" element={<CatchAllRedirect />} />
        </Routes>
      </BrowserRouter>
      </PresenceProvider>
    </AuthProvider>
  )
}

export default App
