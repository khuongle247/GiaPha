import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import Layout from './components/Layout';
import Loading from './components/Loading';
import { useAuthStore } from './services/authStore';

const Home = lazy(() => import('./pages/Home'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const Story = lazy(() => import('./pages/Story'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
// const Discover = lazy(() => import('./pages/Discover'));
const CreateTree = lazy(() => import('./pages/CreateTree'));
const JoinTree = lazy(() => import('./pages/JoinTree'));
const FtLayout = lazy(() => import('./pages/ft/FtLayout'));
const FtOverview = lazy(() => import('./pages/ft/FtOverview'));
const FtTree = lazy(() => import('./pages/ft/FtTree'));
const FtPersons = lazy(() => import('./pages/ft/FtPersons'));
const FtNews = lazy(() => import('./pages/ft/FtNews'));
const FtMembers = lazy(() => import('./pages/ft/FtMembers'));
const FtInvitations = lazy(() => import('./pages/ft/FtInvitations'));
const FtEvents = lazy(() => import('./pages/ft/FtEvents'));
const FtSettings = lazy(() => import('./pages/ft/FtSettings'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pathname]);
  return null;
}

function RequireAuth({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function App() {
  return (
    <Suspense fallback={<Loading />}>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route path="story" element={<Story />} />
          {/* Tạm ẩn trang Khám Phá: chuyển hướng về trang chủ */}
          <Route path="discover" element={<Navigate to="/" replace />} />
          <Route path="explore" element={<Navigate to="/" replace />} />
          <Route path="join" element={<JoinTree />} />
          <Route
            path="dashboard"
            element={
              <RequireAuth>
                <Dashboard />
              </RequireAuth>
            }
          />
          <Route
            path="f/new"
            element={
              <RequireAuth>
                <CreateTree />
              </RequireAuth>
            }
          />
        </Route>

        {/* Không gian làm việc theo gia phả */}
        <Route
          path="/f/:ftId"
          element={
            <RequireAuth>
              <FtLayout />
            </RequireAuth>
          }
        >
          <Route index element={<FtOverview />} />
          <Route path="tree" element={<FtTree />} />
          <Route path="persons" element={<FtPersons />} />
          <Route path="news" element={<FtNews />} />
          <Route path="members" element={<FtMembers />} />
          <Route path="invitations" element={<FtInvitations />} />
          <Route path="events" element={<FtEvents />} />
          <Route path="settings" element={<FtSettings />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default App;