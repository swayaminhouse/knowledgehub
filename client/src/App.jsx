import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { FAQProvider } from './context/FAQContext';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { AppLayout } from './components/layout/AppLayout';
import { BackgroundGraphics } from './components/common/BackgroundGraphics';
import { SaraswatiWidget } from './components/common/SaraswatiWidget';

const lazyNamed = (importer, exportName) =>
  lazy(() => importer().then((m) => ({ default: m[exportName] })));

// Lazy-loaded Route Chunks
const Login = lazyNamed(() => import('./pages/Login'), 'Login');
const Register = lazyNamed(() => import('./pages/Register'), 'Register');
const AdminRegister = lazyNamed(() => import('./pages/AdminRegister'), 'AdminRegister');
const AdminLogin = lazyNamed(() => import('./pages/AdminLogin'), 'AdminLogin');

const Dashboard = lazyNamed(() => import('./pages/Dashboard'), 'Dashboard');
const Library = lazyNamed(() => import('./pages/Library'), 'Library');
const AddResource = lazyNamed(() => import('./pages/AddResource'), 'AddResource');
const ResourceDetails = lazyNamed(() => import('./pages/ResourceDetails'), 'ResourceDetails');
const EditResource = lazyNamed(() => import('./pages/EditResource'), 'EditResource');
const MyNotes = lazyNamed(() => import('./pages/MyNotes'), 'MyNotes');
const RecentlyAccessed = lazyNamed(() => import('./pages/RecentlyAccessed'), 'RecentlyAccessed');
const Settings = lazyNamed(() => import('./pages/Settings'), 'Settings');
const NotFound = lazyNamed(() => import('./pages/NotFound'), 'NotFound');

const FAQDashboard = lazyNamed(() => import('./pages/FAQDashboard'), 'FAQDashboard');
const ExploreProblems = lazyNamed(() => import('./pages/ExploreProblems'), 'ExploreProblems');
const AddProblem = lazyNamed(() => import('./pages/AddProblem'), 'AddProblem');
const ProblemDetails = lazyNamed(() => import('./pages/ProblemDetails'), 'ProblemDetails');
const MyContributions = lazyNamed(() => import('./pages/MyContributions'), 'MyContributions');
const PendingReviews = lazyNamed(() => import('./pages/PendingReviews'), 'PendingReviews');

function PageFallback() {
  return (
    <div
      style={{
        minHeight: '45vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          width: 32,
          height: 32,
          borderRadius: '50%',
          border: '3px solid var(--color-border, #dbe5ef)',
          borderTopColor: 'var(--color-primary, #003c52)',
          animation: 'kh-spin 0.7s linear infinite',
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <FAQProvider>
        <BackgroundGraphics />
        <SaraswatiWidget />
        <BrowserRouter>
          <Suspense fallback={<PageFallback />}>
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
          </Suspense>
        </BrowserRouter>
      </FAQProvider>
    </AuthProvider>
  );
}
