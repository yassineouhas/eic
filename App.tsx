import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/layout/Layout';
import DashboardPage from './pages/DashboardPage';
import ProjectsPage from './pages/ProjectsPage';
import SubProjectsPage from './pages/SubProjectsPage';
import TasksPage from './pages/TasksPage';
import HoursPage from './pages/HoursPage';
import CalendarPage from './pages/CalendarPage';
import LeavePage from './pages/LeavePage';
import LeaveCalendarPage from './pages/LeaveCalendarPage';
import ProfilePage from './pages/ProfilePage';
import GuidePage from './pages/GuidePage';
import LoginPage from './pages/LoginPage';
import { useAppContext } from './hooks/useAppContext';
import ProductionFollowUpPage from './pages/ProductionFollowUpPage';
import UsersPage from './pages/UsersPage';

function App() {
  const { state } = useAppContext();
  const { currentUser } = state;
  const isAuthenticated = !!currentUser;
  const isAdmin = currentUser?.role === 'admin';

  return (
    <Routes>
      {isAuthenticated ? (
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="projects" element={<ProjectsPage />} />
          <Route path="sub-projects" element={<SubProjectsPage />} />
          <Route path="tasks" element={<TasksPage />} />
          <Route path="hours" element={<HoursPage />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="leave" element={<LeavePage />} />
          <Route path="leave/calendar" element={<LeaveCalendarPage />} />
          <Route path="production-follow-up" element={<ProductionFollowUpPage />} />
          <Route path="profile" element={<ProfilePage />} />
          {isAdmin && <Route path="users" element={<UsersPage />} />}
          <Route path="guide" element={<GuidePage />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      ) : (
        <>
          <Route path="/login" element={<LoginPage />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </>
      )}
    </Routes>
  );
}

export default App;
