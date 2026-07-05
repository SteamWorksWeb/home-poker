import React, { useState, useContext } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Coins,
  Trophy,
  Medal,
  Settings,
  ChevronLeft,
  ChevronRight,
  User,
  LogOut,
  Wifi,
  WifiOff,
  Shield,
} from 'lucide-react';
import { AuthContext } from '../../contexts/AuthContext';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/cash-games', icon: Coins, label: 'Cash Games' },
  { to: '/tournaments', icon: Trophy, label: 'Tournaments' },
  { to: '/leaderboard', icon: Medal, label: 'Leaderboard' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

// Admin nav item — conditionally added per user role
const adminNavItem = { to: '/admin', icon: Shield, label: 'Admin' };

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const auth = useContext(AuthContext);

  // Use real user data from auth context, fall back to mock data
  const player = auth?.user ? {
    username: auth.user.username,
    chipBalance: auth.user.chipBalance ?? 24750,
    avatarInitial: auth.user.username?.charAt(0).toUpperCase() || 'A',
    level: 12,
    role: auth.user.role,
  } : {
    username: 'AceHunter',
    chipBalance: 24750,
    avatarInitial: 'A',
    level: 12,
    role: 'PLAYER',
  };

  const isAdmin = player.role === 'ADMIN';
  // Build items list — insert admin link right before Settings
  const items = isAdmin
    ? [...navItems.slice(0, 4), adminNavItem, ...navItems.slice(4)]
    : navItems;

  return (
    <aside
      className={`
        relative flex flex-col h-screen
        bg-gradient-sidebar border-r border-white/[0.06]
        transition-all duration-300 ease-out
        ${collapsed ? 'w-[72px]' : 'w-[260px]'}
        shrink-0
      `}
    >
      {/* ─── Logo / Brand ───────────────────────────────── */}
      <div className={`flex items-center gap-3 px-4 h-16 border-b border-white/[0.06] ${collapsed ? 'justify-center' : ''}`}>
        <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-poker-cyan to-poker-emerald flex items-center justify-center shrink-0 shadow-neon-cyan">
          <span className="text-poker-bg-900 font-black text-sm">♠</span>
        </div>
        {!collapsed && (
          <div className="animate-fade-in">
            <h1 className="text-sm font-bold text-poker-text-primary tracking-tight leading-none">
              HOME POKER
            </h1>
            <p className="text-[10px] text-poker-text-muted tracking-[0.2em] uppercase">
              Platform
            </p>
          </div>
        )}
      </div>

      {/* ─── Player Profile Card ────────────────────────── */}
      <div className={`px-3 py-4 border-b border-white/[0.06] ${collapsed ? 'flex justify-center' : ''}`}>
        {collapsed ? (
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-poker-cyan/20 to-poker-emerald/20 border border-poker-cyan-border flex items-center justify-center">
            <span className="text-poker-cyan font-bold text-sm">{player.avatarInitial}</span>
          </div>
        ) : (
          <div className="glass-panel p-3 animate-fade-in">
            <div className="flex items-center gap-3">
              {/* Avatar */}
              <div className="relative">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-poker-cyan/20 to-poker-emerald/20 border border-poker-cyan-border flex items-center justify-center">
                  <span className="text-poker-cyan font-bold text-sm">{player.avatarInitial}</span>
                </div>
                {/* Online indicator */}
                <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-poker-emerald border-2 border-poker-bg-800 shadow-neon-emerald" />
              </div>
              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-poker-text-primary truncate">
                  {player.username}
                </p>
                <p className="text-xs text-poker-text-muted">
                  Level {player.level}
                </p>
              </div>
            </div>
            {/* Chip Balance */}
            <div className="mt-3 flex items-center justify-between px-1">
              <span className="text-[10px] text-poker-text-muted uppercase tracking-wider">Balance</span>
              <div className="flex items-center gap-1.5">
                <Coins className="w-3.5 h-3.5 text-poker-amber" />
                <span className="text-sm font-bold text-poker-amber">
                  {player.chipBalance.toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ─── Navigation Links ───────────────────────────── */}
      <nav className="flex-1 py-3 px-2 space-y-1 overflow-y-auto">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) => `
              group flex items-center gap-3 px-3 py-2.5 rounded-xl
              transition-all duration-200 ease-out
              ${collapsed ? 'justify-center' : ''}
              ${isActive
                ? 'bg-poker-cyan/10 text-poker-cyan shadow-[inset_0_0_0_1px_rgba(0,229,255,0.2)]'
                : 'text-poker-text-secondary hover:text-poker-text-primary hover:bg-white/[0.04]'
              }
            `}
          >
            {({ isActive }) => (
              <>
                <item.icon
                  className={`w-5 h-5 shrink-0 transition-all duration-200 ${isActive ? 'text-poker-cyan drop-shadow-[0_0_6px_rgba(0,229,255,0.5)]' : 'group-hover:text-poker-text-primary'
                    }`}
                />
                {!collapsed && (
                  <span className="text-sm font-medium truncate animate-fade-in">
                    {item.label}
                  </span>
                )}
                {/* Active indicator bar */}
                {isActive && !collapsed && (
                  <div className="ml-auto w-1.5 h-1.5 rounded-full bg-poker-cyan shadow-neon-cyan" />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* ─── Connection Status ──────────────────────────── */}
      <div className={`px-3 py-2 border-t border-white/[0.06] ${collapsed ? 'flex justify-center' : ''}`}>
        {collapsed ? (
          <div className="status-connected" title="Connected" />
        ) : (
          <div className="flex items-center gap-2 px-2 animate-fade-in">
            <div className="status-connected" />
            <span className="text-[11px] text-poker-emerald font-medium">Connected</span>
          </div>
        )}
      </div>

      {/* ─── Collapse Toggle ────────────────────────────── */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="
          absolute -right-3 top-20
          w-6 h-6 rounded-full
          bg-poker-bg-700 border border-white/[0.1]
          flex items-center justify-center
          text-poker-text-muted hover:text-poker-text-primary
          hover:bg-poker-bg-600 hover:border-poker-cyan-border
          transition-all duration-200
          shadow-card
          z-10
        "
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {collapsed ? (
          <ChevronRight className="w-3.5 h-3.5" />
        ) : (
          <ChevronLeft className="w-3.5 h-3.5" />
        )}
      </button>
    </aside>
  );
}
