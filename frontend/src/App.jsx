import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import StudyingLoader from './components/StudyingLoader';
import WelcomePage from './pages/WelcomePage';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import LearningCategoryPage from './pages/LearningCategoryPage';
import ChatbotPage from './pages/ChatbotPage';
import DictionaryPage from './pages/DictionaryPage';
import MindMapPage from './pages/MindMapPage';
import SmartPointsPage from './pages/SmartPointsPage';
import QuizPage from './pages/QuizPage';
import UploadNotesPage from './pages/UploadNotesPage';
import HistoryProgressPage from './pages/HistoryProgressPage';

function ProtectedLayout({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <StudyingLoader message="Loading SmartLearn AI..." />
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/auth?mode=login" replace />;
  }
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />
      <main className="flex-1">{children}</main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<WelcomePage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedLayout>
                <DashboardPage />
              </ProtectedLayout>
            }
          />
          <Route
            path="/learn/:category"
            element={
              <ProtectedLayout>
                <LearningCategoryPage />
              </ProtectedLayout>
            }
          />
          <Route
            path="/chat"
            element={
              <ProtectedLayout>
                <ChatbotPage />
              </ProtectedLayout>
            }
          />
          <Route
            path="/dictionary"
            element={
              <ProtectedLayout>
                <DictionaryPage />
              </ProtectedLayout>
            }
          />
          <Route
            path="/mindmap"
            element={
              <ProtectedLayout>
                <MindMapPage />
              </ProtectedLayout>
            }
          />
          <Route
            path="/smart-points"
            element={
              <ProtectedLayout>
                <SmartPointsPage />
              </ProtectedLayout>
            }
          />
          <Route
            path="/quiz"
            element={
              <ProtectedLayout>
                <QuizPage />
              </ProtectedLayout>
            }
          />
          <Route
            path="/upload"
            element={
              <ProtectedLayout>
                <UploadNotesPage />
              </ProtectedLayout>
            }
          />
          <Route
            path="/history"
            element={
              <ProtectedLayout>
                <HistoryProgressPage />
              </ProtectedLayout>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
