/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { useApp } from './store';
import LoginPage from './features/auth/LoginPage';
import AdminPanel from './features/admin/AdminPanel';
import TeacherPanel from './features/teacher/TeacherPanel';
import StudentPanel from './features/student/StudentPanel';
import StaffPortal from './features/staff/StaffPortal';
import ExamEngine from './features/exam/ExamEngine';
import ToastContainer from './components/ToastContainer';
import StartupLoadingScreen from './components/StartupLoadingScreen';
import DatabaseConnectionFailure from './components/DatabaseConnectionFailure';

export default function App() {
  const {
    token,
    user,
    activeExam,
    initializeApp,
    schoolSettings,
    isLoading,
    bootstrapStep,
    bootstrapStage,
    bootstrapMessage,
    bootstrapError
  } = useApp();

  // Update HTML document title dynamically based on institutional settings
  useEffect(() => {
    if (schoolSettings && schoolSettings.schoolName) {
      document.title = `CBT System - ${schoolSettings.schoolName}`;
    } else {
      document.title = 'CBT System';
    }
  }, [schoolSettings]);

  // Global listener for Esc key to ensure any user can exit fullscreen
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Esc') {
        if (document.fullscreenElement) {
          // If browser didn't exit automatically, call exitFullscreen
          if (document.exitFullscreen) {
            document.exitFullscreen().catch(() => {});
          }
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Priority 1: If database bootstrap failed, present Connection Failure Page with retry option
  if (bootstrapError) {
    return (
      <DatabaseConnectionFailure
        stage={bootstrapError.stage}
        message={bootstrapError.message}
        details={bootstrapError.details}
        onRetry={initializeApp}
      />
    );
  }

  // Priority 2: Full-screen Loading Experience during active startup initialization
  if (isLoading) {
    return (
      <StartupLoadingScreen
        stage={bootstrapStage}
        stepMessage={bootstrapMessage}
        stepNumber={bootstrapStep}
        totalSteps={8}
        schoolName={schoolSettings?.schoolName}
        schoolLogo={schoolSettings?.schoolLogo}
      />
    );
  }

  // Priority 3: Standard Core App Routing
  const renderCoreView = () => {
    if (!token || !user) {
      return <LoginPage />;
    }

    // Active Testing locks the student in the Exam Engine
    if (activeExam) {
      return <ExamEngine />;
    }

    switch (user.role) {
      case 'ADMIN':
        return <AdminPanel />;
      case 'TEACHER':
        return <TeacherPanel />;
      case 'STUDENT':
        return <StudentPanel />;
      case 'LIBRARIAN':
      case 'ACCOUNTANT':
        return <StaffPortal />;
      default:
        return <LoginPage />;
    }
  };

  return (
    <>
      {renderCoreView()}
      <ToastContainer />
    </>
  );
}
