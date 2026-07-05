/**
 * LoginModal — Quick login overlay for unauthenticated users.
 *
 * Displays a compact login/register form with tabs. Auto-shows when
 * the user needs to authenticate to interact with the table.
 * Premium dark glassmorphism aesthetic matching the rest of the app.
 */

import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { LogIn, UserPlus, X, Eye, EyeOff } from 'lucide-react';

export default function LoginModal({ isOpen, onClose }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 150);
      setError('');
    }
  }, [isOpen, mode]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (mode === 'login') {
        await login(username, password);
      } else {
        if (!email) {
          setError('Email is required for registration');
          setLoading(false);
          return;
        }
        await register(username, email, password);
      }
      onClose?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="
        relative z-10 w-full max-w-sm mx-4
        bg-poker-bg-800/95 backdrop-blur-xl
        border border-white/[0.08] rounded-2xl
        shadow-2xl shadow-black/40
        animate-fade-in
      ">
        {/* Header */}
        <div className="flex items-center justify-between p-5 pb-0">
          <h3 className="text-lg font-bold text-poker-text-primary">
            {mode === 'login' ? 'Welcome Back' : 'Create Account'}
          </h3>
          {onClose && (
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-poker-text-muted hover:text-poker-text-primary hover:bg-white/[0.06] transition-all"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mx-5 mt-4 p-1 rounded-xl bg-poker-bg-900/50">
          <button
            onClick={() => setMode('login')}
            className={`
              flex-1 py-2 text-sm font-medium rounded-lg transition-all duration-200
              ${mode === 'login'
                ? 'bg-poker-cyan/20 text-poker-cyan border border-poker-cyan/30'
                : 'text-poker-text-muted hover:text-poker-text-secondary'}
            `}
          >
            <LogIn className="w-3.5 h-3.5 inline mr-1.5" />
            Login
          </button>
          <button
            onClick={() => setMode('register')}
            className={`
              flex-1 py-2 text-sm font-medium rounded-lg transition-all duration-200
              ${mode === 'register'
                ? 'bg-poker-cyan/20 text-poker-cyan border border-poker-cyan/30'
                : 'text-poker-text-muted hover:text-poker-text-secondary'}
            `}
          >
            <UserPlus className="w-3.5 h-3.5 inline mr-1.5" />
            Register
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-3">
          {/* Username */}
          <div>
            <label className="block text-xs font-medium text-poker-text-muted mb-1.5">Username</label>
            <input
              ref={inputRef}
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username"
              required
              className="
                w-full px-3.5 py-2.5 rounded-xl text-sm
                bg-poker-bg-900/60 border border-white/[0.08]
                text-poker-text-primary placeholder:text-poker-text-muted/50
                focus:outline-none focus:border-poker-cyan/40 focus:ring-1 focus:ring-poker-cyan/20
                transition-all duration-200
              "
            />
          </div>

          {/* Email (register only) */}
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-medium text-poker-text-muted mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="
                  w-full px-3.5 py-2.5 rounded-xl text-sm
                  bg-poker-bg-900/60 border border-white/[0.08]
                  text-poker-text-primary placeholder:text-poker-text-muted/50
                  focus:outline-none focus:border-poker-cyan/40 focus:ring-1 focus:ring-poker-cyan/20
                  transition-all duration-200
                "
              />
            </div>
          )}

          {/* Password */}
          <div>
            <label className="block text-xs font-medium text-poker-text-muted mb-1.5">Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                required
                className="
                  w-full px-3.5 py-2.5 pr-10 rounded-xl text-sm
                  bg-poker-bg-900/60 border border-white/[0.08]
                  text-poker-text-primary placeholder:text-poker-text-muted/50
                  focus:outline-none focus:border-poker-cyan/40 focus:ring-1 focus:ring-poker-cyan/20
                  transition-all duration-200
                "
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-poker-text-muted hover:text-poker-text-primary transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="
              w-full py-2.5 rounded-xl text-sm font-semibold
              bg-gradient-to-r from-poker-cyan to-emerald-400
              text-poker-bg-900 hover:shadow-glow-cyan
              transition-all duration-200
              disabled:opacity-50 disabled:cursor-not-allowed
            "
          >
            {loading
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
          </button>

          {/* Quick login hint */}
          <p className="text-center text-[11px] text-poker-text-muted/60 pt-1">
            Test accounts: <span className="text-poker-text-muted">admin / admin123</span> or <span className="text-poker-text-muted">player1 / player123</span>
          </p>
        </form>
      </div>
    </div>
  );
}
