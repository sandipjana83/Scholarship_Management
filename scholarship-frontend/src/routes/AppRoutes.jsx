import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ROLES, OFFICIAL_ROLES } from '../utils/constants';
import ProtectedRoute from './ProtectedRoute';
import PortalLayout from '../components/layout/PortalLayout';

// Public & Auth Pages
import LandingPage from '../pages/public/LandingPage';
import StudentRegisterPage from '../pages/auth/StudentRegisterPage';
import StudentLoginPage from '../pages/auth/StudentLoginPage';
import AdminLoginPage from '../pages/auth/AdminLoginPage';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage';
import ResetPasswordPage from '../pages/auth/ResetPasswordPage';
// Student Pages (14 total including Landing, Register, Login)
import StudentDashboardPage from '../pages/student/StudentDashboardPage';
import StudentProfilePage from '../pages/student/StudentProfilePage';
import SchemesListPage from '../pages/student/SchemesListPage';
import SchemeDetailsPage from '../pages/student/SchemeDetailsPage';
import ApplicationFormPage from '../pages/student/ApplicationFormPage';
import DocumentUploadPage from '../pages/student/DocumentUploadPage';
import ApplicationTrackingPage from '../pages/student/ApplicationTrackingPage';
import ApplicationTimelinePage from '../pages/student/ApplicationTimelinePage';
import DeficiencyResponsePage from '../pages/student/DeficiencyResponsePage';
import NotificationsPage from '../pages/student/NotificationsPage';
import ProfileSettingsPage from '../pages/student/ProfileSettingsPage';

// Admin Pages (13 total including Admin Login)
import AdminDashboardPage from '../pages/admin/AdminDashboardPage';
import ApplicationManagementPage from '../pages/admin/ApplicationManagementPage';
import SchemeManagementPage from '../pages/admin/SchemeManagementPage';
import EligibilityRuleConfigPage from '../pages/admin/EligibilityRuleConfigPage';
import DocumentVerificationPage from '../pages/admin/DocumentVerificationPage';
import OcrResultsViewerPage from '../pages/admin/OcrResultsViewerPage';
import EligibilityReviewPage from '../pages/admin/EligibilityReviewPage';
import DeficiencyManagementPage from '../pages/admin/DeficiencyManagementPage';
import SelectionManagementPage from '../pages/admin/SelectionManagementPage';
import FellowshipManagementPage from '../pages/admin/FellowshipManagementPage';
import AnalyticsReportsPage from '../pages/admin/AnalyticsReportsPage';
import AuditLogsPage from '../pages/admin/AuditLogsPage';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public & Authentication */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/register" element={<StudentRegisterPage />} />
      <Route path="/login" element={<StudentLoginPage />} />
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password/:uid/:token" element={<ResetPasswordPage />} />

      {/* Student Portal */}
      <Route
        path="/student"
        element={
          <ProtectedRoute allowedRoles={[ROLES.STUDENT]}>
            <PortalLayout mode="student" />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<StudentDashboardPage />} />
        <Route path="profile" element={<StudentProfilePage />} />
        <Route path="schemes" element={<SchemesListPage />} />
        <Route path="schemes/:schemeId" element={<SchemeDetailsPage />} />
        <Route path="apply" element={<ApplicationFormPage />} />
        <Route path="apply/:schemeId" element={<ApplicationFormPage />} />
        <Route path="documents" element={<DocumentUploadPage />} />
        <Route path="tracking" element={<ApplicationTrackingPage />} />
        <Route path="timeline/:applicationId" element={<ApplicationTimelinePage />} />
        <Route path="deficiencies" element={<DeficiencyResponsePage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="settings" element={<ProfileSettingsPage />} />
      </Route>

      {/* Admin & Official Portal */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={OFFICIAL_ROLES}>
            <PortalLayout mode="admin" />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboardPage />} />
        <Route path="applications" element={<ApplicationManagementPage />} />
        <Route
          path="schemes"
          element={
            <ProtectedRoute allowedRoles={[ROLES.SCHEME_ADMIN, ROLES.SUPER_ADMIN]}>
              <SchemeManagementPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="eligibility-rules"
          element={
            <ProtectedRoute allowedRoles={[ROLES.SCHEME_ADMIN, ROLES.SUPER_ADMIN]}>
              <EligibilityRuleConfigPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="document-verification"
          element={
            <ProtectedRoute allowedRoles={[ROLES.VERIFICATION_OFFICER, ROLES.SCHEME_ADMIN, ROLES.SUPER_ADMIN]}>
              <DocumentVerificationPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="ocr-results"
          element={
            <ProtectedRoute allowedRoles={[ROLES.VERIFICATION_OFFICER, ROLES.SCHEME_ADMIN, ROLES.SUPER_ADMIN]}>
              <OcrResultsViewerPage />
            </ProtectedRoute>
          }
        />
        <Route path="eligibility-review" element={<EligibilityReviewPage />} />
        <Route
          path="deficiencies"
          element={
            <ProtectedRoute allowedRoles={[ROLES.VERIFICATION_OFFICER, ROLES.SCHEME_ADMIN, ROLES.SUPER_ADMIN]}>
              <DeficiencyManagementPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="selection"
          element={
            <ProtectedRoute allowedRoles={[ROLES.SELECTION_COMMITTEE, ROLES.SCHEME_ADMIN, ROLES.SUPER_ADMIN]}>
              <SelectionManagementPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="fellowships"
          element={
            <ProtectedRoute allowedRoles={[ROLES.SCHEME_ADMIN, ROLES.SUPER_ADMIN]}>
              <FellowshipManagementPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="analytics"
          element={
            <ProtectedRoute allowedRoles={[ROLES.SCHEME_ADMIN, ROLES.SELECTION_COMMITTEE, ROLES.SUPER_ADMIN]}>
              <AnalyticsReportsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="audit-logs"
          element={
            <ProtectedRoute allowedRoles={[ROLES.SCHEME_ADMIN, ROLES.SUPER_ADMIN]}>
              <AuditLogsPage />
            </ProtectedRoute>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
