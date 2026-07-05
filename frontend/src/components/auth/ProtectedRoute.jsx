/**
 * ProtectedRoute — Role-Based Route Guard
 *
 * Wraps a component to ensure the user is authenticated and has the
 * required role. If not authenticated, redirects to the home page.
 * If authenticated but wrong role, shows an access denied message.
 */

import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

export default function ProtectedRoute({ children, requiredRole }) {
    const { user, loading, isAuthenticated } = useAuth();

    // Still loading auth state — show nothing or a spinner
    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="flex flex-col items-center gap-3">
                    <div className="w-8 h-8 rounded-full border-2 border-poker-cyan border-t-transparent animate-spin" />
                    <p className="text-sm text-poker-text-muted">Verifying access...</p>
                </div>
            </div>
        );
    }

    // Not authenticated — redirect home
    if (!isAuthenticated) {
        return <Navigate to="/" replace />;
    }

    // Authenticated but wrong role
    if (requiredRole && user.role !== requiredRole) {
        return (
            <div className="glass-panel p-12 text-center animate-fade-in">
                <div className="w-16 h-16 rounded-full bg-poker-red/10 border border-poker-red/20 flex items-center justify-center mx-auto mb-4">
                    <span className="text-2xl">🔒</span>
                </div>
                <h2 className="text-xl font-bold text-poker-text-primary mb-2">Access Denied</h2>
                <p className="text-sm text-poker-text-muted max-w-md mx-auto">
                    This area requires the <span className="font-semibold text-poker-cyan">{requiredRole}</span> role.
                    Your current role is <span className="font-semibold text-poker-text-primary">{user.role}</span>.
                </p>
                <a
                    href="/"
                    className="inline-flex items-center gap-2 mt-6 px-6 py-2.5 rounded-xl bg-poker-cyan/15 text-poker-cyan border border-poker-cyan/30 hover:bg-poker-cyan/25 hover:shadow-neon-cyan text-sm font-semibold transition-all"
                >
                    Back to Lobby
                </a>
            </div>
        );
    }

    // Authorized — render children
    return children;
}
