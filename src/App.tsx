import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuth } from './store/useAuth';
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './components/AppLayout';
import Login from './pages/Login';
import Register from './pages/Register';
import Home from './pages/Home';
import RecipeList from './pages/RecipeList';
import RecipeDetail from './pages/RecipeDetail';
import RecipeShare from './pages/RecipeShare';
import RecipeCreate from './pages/RecipeCreate';
import Records from './pages/Records';
import Favorites from './pages/Favorites';
import AuditCenter from './pages/AuditCenter';
import Ingredients from './pages/Ingredients';
import Profile from './pages/Profile';

function AuthInit() {
  const { initialized, fetchProfile } = useAuth();
  useEffect(() => {
    if (!initialized) fetchProfile();
  }, []);
  return null;
}

export default function App() {
  return (
    <Router>
      <AuthInit />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route path="/" element={
          <ProtectedRoute roles={['user', 'dietitian', 'admin']}>
            <AppLayout><Home /></AppLayout>
          </ProtectedRoute>
        } />

        <Route path="/recipes" element={
          <ProtectedRoute roles={['user', 'dietitian', 'admin']}>
            <AppLayout><RecipeList /></AppLayout>
          </ProtectedRoute>
        } />

        <Route path="/recipes/create" element={
          <ProtectedRoute roles={['user', 'dietitian', 'admin']}>
            <AppLayout><RecipeCreate /></AppLayout>
          </ProtectedRoute>
        } />

        <Route path="/recipes/share/:token" element={<RecipeShare />} />
        <Route path="/recipes/:id" element={
          <ProtectedRoute roles={['user', 'dietitian', 'admin']}>
            <AppLayout><RecipeDetail /></AppLayout>
          </ProtectedRoute>
        } />

        <Route path="/records" element={
          <ProtectedRoute roles={['user', 'dietitian', 'admin']}>
            <AppLayout><Records /></AppLayout>
          </ProtectedRoute>
        } />

        <Route path="/favorites" element={
          <ProtectedRoute roles={['user', 'dietitian', 'admin']}>
            <AppLayout><Favorites /></AppLayout>
          </ProtectedRoute>
        } />

        <Route path="/audit" element={
          <ProtectedRoute roles={['dietitian', 'admin']}>
            <AppLayout><AuditCenter /></AppLayout>
          </ProtectedRoute>
        } />

        <Route path="/ingredients" element={
          <ProtectedRoute roles={['admin']}>
            <AppLayout><Ingredients /></AppLayout>
          </ProtectedRoute>
        } />

        <Route path="/profile" element={
          <ProtectedRoute roles={['user', 'dietitian', 'admin']}>
            <AppLayout><Profile /></AppLayout>
          </ProtectedRoute>
        } />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}
