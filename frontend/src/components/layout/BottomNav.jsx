/**
 * BottomNav — Mobile Bottom Navigation Bar
 *
 * Replaces the desktop Sidebar on mobile screens (<768px).
 * Uses CSS safe-area-inset-bottom to avoid iPhone home indicator.
 * All touch targets are ≥44×44px for accessibility.
 *
 * Tracks the active route and shows a pulsing indicator.
 * Also shows a compact chip balance and connection status.
 * Conditionally shows Admin link for ADMIN role users.
 */

import React, { useContext } from 'react';
import { NavLink } from 'react-router-dom';
import {
    LayoutDashboard,
    Coins,
    Trophy,
    Medal,
    Settings,
    User,
    Shield,
} from 'lucide-react';
import { AuthContext } from '../../contexts/AuthContext';

const navItems = [
    { to: '/', icon: LayoutDashboard, label: 'Home' },
    { to: '/cash-games', icon: Coins, label: 'Cash' },
    { to: '/tournaments', icon: Trophy, label: 'Tourneys' },
    { to: '/leaderboard', icon: Medal, label: 'Leaderboard' },
    { to: '/settings', icon: Settings, label: 'Settings' },
];

const adminNavItem = { to: '/admin', icon: Shield, label: 'Admin' };

export default function BottomNav() {
    const auth = useContext(AuthContext);
    const isAdmin = auth?.user?.role === 'ADMIN';

    // Build items — insert admin link before Settings on mobile
    const items = isAdmin
        ? [...navItems.slice(0, 4), adminNavItem, ...navItems.slice(4)]
        : navItems;

    return (
        <nav
            className="
        fixed bottom-0 left-0 right-0 z-50
        md:hidden
        bg-poker-bg-900/95 backdrop-blur-2xl
        border-t border-white/[0.06]
        safe-area-bottom
        flex items-center justify-around
        h-[64px] /* minimum 44px × 2 for home indicator clearance */
      "
            aria-label="Mobile navigation"
        >
            {items.map((item) => (
                <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    className={({ isActive }) => `
            group relative flex flex-col items-center justify-center
            min-w-[44px] min-h-[44px]
            px-3 py-1.5 rounded-xl
            transition-all duration-200 ease-out
            ${isActive
                            ? 'text-poker-cyan'
                            : 'text-poker-text-muted hover:text-poker-text-secondary'
                        }
          `}
                    aria-label={item.label}
                >
                    {({ isActive }) => (
                        <>
                            <item.icon
                                className={`
                  w-5 h-5 mb-0.5 transition-all duration-200
                  ${isActive
                                        ? 'drop-shadow-[0_0_6px_rgba(0,229,255,0.5)]'
                                        : 'group-hover:scale-110'
                                    }
                `}
                            />
                            <span className="text-[10px] font-medium leading-none">
                                {item.label}
                            </span>
                            {/* Active dot indicator */}
                            {isActive && (
                                <div className="
                  absolute -top-0.5 left-1/2 -translate-x-1/2
                  w-1 h-1 rounded-full
                  bg-poker-cyan shadow-neon-cyan
                " />
                            )}
                        </>
                    )}
                </NavLink>
            ))}
        </nav>
    );
}
