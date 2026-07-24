import { Routes, Route, useLocation } from 'react-router-dom';
import { lazy, Suspense, useEffect } from 'react';
import Layout from './components/Layout';
import Loading from './components/Loading';

const Home = lazy(() => import('./pages/Home'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const FamilyTree = lazy(() => import('./pages/FamilyTree'));
const Members = lazy(() => import('./pages/Members'));
const News = lazy(() => import('./pages/News'));
const Events = lazy(() => import('./pages/Events'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pathname]);
  return null;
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
          <Route path="family-tree" element={<FamilyTree />} />
          <Route path="members" element={<Members />} />
          <Route path="news" element={<News />} />
          <Route path="events" element={<Events />} />
        </Route>
      </Routes>
    </Suspense>
  );
}

export default App;