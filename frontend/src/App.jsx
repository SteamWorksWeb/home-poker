import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import MainLayout from './components/layout/MainLayout';
import GameList from './components/lobby/GameList';
import PokerTableCanvas from './components/table/PokerTableCanvas';
import AdminDashboard from './components/admin/AdminDashboard';
import ProtectedRoute from './components/auth/ProtectedRoute';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<MainLayout />}>
            <Route path="/" element={<GameList />} />
            <Route path="/cash-games" element={<GameList />} />
            <Route path="/tournaments" element={<GameList />} />
            <Route path="/table/:tableId" element={<PokerTableCanvas />} />

            {/* Admin — only accessible by ADMIN role */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute requiredRole="ADMIN">
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
