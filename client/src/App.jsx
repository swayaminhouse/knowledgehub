import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { FAQProvider } from './context/FAQContext';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { AppLayout } from './components/layout/AppLayout';

import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Dashboard } from './pages/Dashboard';
import { Library } from './pages/Library';
import { AddResource } from './pages/AddResource';
import { ResourceDetails } from './pages/ResourceDetails';
import { EditResource } from './pages/EditResource';
import { MyNotes } from './pages/MyNotes';
import { RecentlyAccessed } from './pages/RecentlyAccessed';
import { Settings } from './pages/Settings';
import { NotFound } from './pages/NotFound';
import { AdminRegister } from './pages/AdminRegister';
import { AdminLogin } from './pages/AdminLogin';

import { FAQDashboard } from './pages/FAQDashboard';
import { ExploreProblems } from './pages/ExploreProblems';
import { AddProblem } from './pages/AddProblem';
import { ProblemDetails } from './pages/ProblemDetails';
import { MyContributions } from './pages/MyContributions';
import { PendingReviews } from './pages/PendingReviews';

export default function App() {
  return (
    <AuthProvider>
      <FAQProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/admin-register" element={<AdminRegister />} />
            <Route path="/admin-login" element={<AdminLogin />} />

            {/* Authenticated Workspace Shell */}
            <Route
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/" element={<Dashboard />} />
              <Route path="/library" element={<Library />} />
              <Route path="/add-resource" element={<AddResource />} />
              <Route path="/resources/:id" element={<ResourceDetails />} />
              <Route path="/resources/:id/edit" element={<EditResource />} />
              <Route path="/notes" element={<MyNotes />} />
              <Route path="/recent" element={<RecentlyAccessed />} />
              <Route path="/settings" element={<Settings />} />

              {/* Developer FAQ Module Routes */}
              <Route path="/faq" element={<FAQDashboard />} />
              <Route path="/faq/explore" element={<ExploreProblems />} />
              <Route path="/faq/add" element={<AddProblem />} />
              <Route path="/faq/:id" element={<ProblemDetails />} />
              <Route path="/faq/my-contributions" element={<MyContributions />} />
              <Route path="/faq/pending-reviews" element={<PendingReviews />} />

              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </FAQProvider>
    </AuthProvider>
  );
}
