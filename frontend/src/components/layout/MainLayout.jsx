/**
 * MainLayout — Primary Application Shell
 *
 * Desktop: Sidebar (fixed left) + TopBar + Content
 * Mobile:  Full-width Content + BottomNav (fixed bottom)
 *
 * Uses CSS safe-area-inset-* to handle iPhone notches / Dynamic Island.
 * All interactive elements respect min 44×44px touch targets.
 * Content area has safe-area-bottom padding on mobile to avoid BottomNav overlap.
 */

import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import {
  Search,
  Bell,
  Zap,
  Coins,
} from 'lucide-react';
import Sidebar from './Sidebar';
import BottomNav from './BottomNav';

export default function MainLayout() {
  const [searchQuery, setSearchQuery] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const location = useLocation();

  // Hide sidebar topbar on table view for fullscreen canvas
  const isTableView = location.pathname.startsWith('/table/');

  // Mock notifications
  const notifications = [
    { id: 1, text: 'Tournament "Sunday Showdown" starts in 15 min', time: '2m ago', unread: true },
    { id: 2, text: 'You placed 3rd in "Friday Frenzy"', time: '1h ago', unread: true },
    { id: 3, text: 'New table "Midnight Aces" is now open', time: '3h ago', unread: false },
  ];

  const unreadCount = notifications.filter((n) => n.unread).length;

  return (
    <div className="flex h-screen overflow-hidden bg-poker-bg-900">
      {/* ─── Sidebar (Desktop only) ──────────────────────── */}
      <div className="hidden md:block shrink-0">
        <Sidebar />
      </div>

      {/* ─── Main Content Area ──────────────────────────── */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* ─── Top Bar (hidden on mobile when on table view) ── */}
        {!isTableView && (
          <header className="
            h-16 shrink-0
            flex items-center justify-between px-4 sm:px-6
            border-b border-white/[0.06]
            bg-poker-bg-900/80 backdrop-blur-xl
            z-20
            safe-area-top
          ">
            {/* Search — hidden on very small screens when not focused */}
            <div className="relative w-full max-w-md hidden sm:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-poker-text-muted" />
              <input
                type="text"
                placeholder="Search tables, tournaments, players..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="
                  w-full pl-10 pr-4 py-2 rounded-xl
                  bg-poker-bg-800 border border-white/[0.06]
                  text-sm text-poker-text-primary placeholder:text-poker-text-muted
                  focus:outline-none focus:border-poker-cyan-border focus:shadow-[0_0_0_3px_rgba(0,229,255,0.08)]
                  transition-all duration-200
                "
              />
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 sm:gap-3 ml-auto">
              {/* Quick Join */}
              <button className="btn-primary text-sm hidden sm:flex min-h-[44px]">
                <Zap className="w-4 h-4" />
                Quick Join
              </button>

              {/* Notifications */}
              <div className="relative">
                <button
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="
                    relative w-10 h-10 min-w-[44px] min-h-[44px] rounded-xl
                    bg-poker-bg-800 border border-white/[0.06]
                    flex items-center justify-center
                    text-poker-text-secondary hover:text-poker-text-primary
                    hover:border-poker-cyan-border
                    transition-all duration-200
                  "
                  aria-label="Notifications"
                >
                  <Bell className="w-4.5 h-4.5" />
                  {unreadCount > 0 && (
                    <span className="
                      absolute -top-1 -right-1
                      w-4.5 h-4.5 rounded-full
                      bg-poker-red text-[10px] font-bold text-white
                      flex items-center justify-center
                      shadow-neon-red
                      animate-pulse-slow
                    ">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {/* Notification Dropdown */}
                {showNotifications && (
                  <div className="
                    absolute right-0 top-12 w-80
                    glass-panel shadow-card p-1
                    animate-fade-in z-50
                  ">
                    <div className="px-3 py-2 border-b border-white/[0.06]">
                      <h3 className="text-sm font-semibold text-poker-text-primary">Notifications</h3>
                    </div>
                    {notifications.map((notif) => (
                      <button
                        key={notif.id}
                        className="
                          w-full text-left px-3 py-2.5 rounded-xl
                          min-h-[44px]
                          hover:bg-white/[0.04] transition-colors duration-150
                          flex items-start gap-2.5
                        "
                      >
                        {notif.unread && (
                          <div className="w-1.5 h-1.5 rounded-full bg-poker-cyan mt-1.5 shrink-0 shadow-neon-cyan" />
                        )}
                        <div className={!notif.unread ? 'pl-4' : ''}>
                          <p className="text-xs text-poker-text-primary leading-relaxed">{notif.text}</p>
                          <p className="text-[10px] text-poker-text-muted mt-0.5">{notif.time}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Player Balance (compact, desktop only) */}
              <div className="
                hidden md:flex items-center gap-2 px-3 py-2 rounded-xl
                bg-poker-bg-800 border border-white/[0.06]
              ">
                <Coins className="w-4 h-4 text-poker-amber" />
                <span className="text-sm font-bold text-poker-amber">24,750</span>
              </div>
            </div>
          </header>
        )}

        {/* ─── Page Content ───────────────────────────────── */}
        <main className={`
          flex-1 overflow-y-auto
          ${isTableView ? 'p-0' : 'p-4 sm:p-6'}
          safe-area-bottom
          pb-[calc(env(safe-area-inset-bottom)_+_72px)] /* space for BottomNav on mobile */
          md:pb-0
        `}>
          <Outlet />
        </main>
      </div>

      {/* ─── Bottom Navigation (Mobile only) ────────────── */}
      <BottomNav />

      {/* ─── Click-away for notification dropdown ─────── */}
      {showNotifications && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setShowNotifications(false)}
        />
      )}
    </div>
  );
}
