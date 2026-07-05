import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Coins,
  Timer,
  TrendingUp,
  ArrowRight,
} from 'lucide-react';

/**
 * Feature badge configuration — maps feature keys to display properties.
 */
const FEATURE_CONFIG = {
  re_entry: { label: 'Re-Entry', class: 'badge-amber' },
  bounty: { label: 'Bounty', class: 'badge-red' },
  cap_limit: { label: 'Cap-Limit', class: 'badge-purple' },
  turbo: { label: 'Turbo', class: 'badge-cyan' },
  deep_stack: { label: 'Deep Stack', class: 'badge-emerald' },
  ante: { label: 'Ante', class: 'badge-cyan' },
};

/**
 * GameCard — individual table card for the lobby grid view.
 * Shows table info, features, player count, and join CTA.
 */
export default function GameCard({ table, index = 0 }) {
  const navigate = useNavigate();

  const playerRatio = table.players / table.maxPlayers;
  const isFull = table.status === 'full' || table.players >= table.maxPlayers;
  const isWaiting = table.status === 'waiting' || table.players === 0;
  const hasOpenSeats = !isFull && !isWaiting;

  const capacityColor = isFull
    ? 'bg-poker-red'
    : playerRatio > 0.7
      ? 'bg-poker-amber'
      : 'bg-poker-emerald';

  const capacityGlow = isFull
    ? 'shadow-neon-red'
    : playerRatio > 0.7
      ? 'shadow-neon-amber'
      : 'shadow-neon-emerald';

  return (
    <div
      className="
        group glass-panel p-4
        hover:shadow-card-hover hover:border-poker-cyan-border/30
        transition-all duration-300 ease-out
        cursor-pointer animate-fade-in
        relative overflow-hidden
      "
      style={{ animationDelay: `${index * 75}ms` }}
      onClick={() => navigate(`/table/${table.id}`)}
    >
      {/* Subtle gradient glow on hover */}
      <div className="
        absolute inset-0 opacity-0 group-hover:opacity-100
        transition-opacity duration-500
        bg-gradient-radial from-poker-cyan/[0.03] via-transparent to-transparent
        pointer-events-none
      " />

      {/* ─── Header: Name + Status ────────────────────── */}
      <div className="flex items-start justify-between mb-3 relative">
        <div>
          <h3 className="text-sm font-bold text-poker-text-primary group-hover:text-white transition-colors duration-200">
            {table.name}
          </h3>
          <p className="text-[11px] text-poker-text-muted mt-0.5">
            {table.gameType}
          </p>
        </div>

        {/* Status badge */}
        {isFull ? (
          <span className="badge-red text-[9px]">Full</span>
        ) : isWaiting ? (
          <span className="badge-emerald text-[9px] animate-pulse-slow">Open</span>
        ) : hasOpenSeats && playerRatio > 0.7 ? (
          <span className="badge-amber text-[9px] animate-pulse-slow">Filling</span>
        ) : null}
      </div>

      {/* ─── Feature Tags ─────────────────────────────── */}
      {table.features.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {table.features.map((feature) => {
            const config = FEATURE_CONFIG[feature] || { label: feature, class: 'badge-cyan' };
            return (
              <span key={feature} className={`${config.class} text-[9px]`}>
                {config.label}
              </span>
            );
          })}
        </div>
      )}

      {/* ─── Stakes Display ───────────────────────────── */}
      <div className="flex items-center gap-3 mb-4">
        <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-poker-bg-900/60 border border-white/[0.04]">
          <Coins className="w-3.5 h-3.5 text-poker-emerald" />
          <span className="text-sm font-mono font-bold text-poker-emerald">
            {table.stakes.display}
          </span>
        </div>
        {table.avgPot > 0 && (
          <div className="flex items-center gap-1 text-[11px] text-poker-text-muted">
            <TrendingUp className="w-3 h-3" />
            <span>Avg pot: <span className="text-poker-text-secondary font-medium">{table.avgPot.toLocaleString()}</span></span>
          </div>
        )}
      </div>

      {/* ─── Player Count Bar ─────────────────────────── */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-poker-text-muted" />
            <span className="text-xs text-poker-text-secondary">
              <span className="font-semibold text-poker-text-primary">{table.players}</span>
              /{table.maxPlayers} players
            </span>
          </div>
          {table.handsPerHour > 0 && (
            <div className="flex items-center gap-1 text-[10px] text-poker-text-muted">
              <Timer className="w-3 h-3" />
              {table.handsPerHour} h/hr
            </div>
          )}
        </div>

        {/* Capacity bar */}
        <div className="w-full h-1.5 rounded-full bg-poker-bg-900 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-700 ease-out ${capacityColor}`}
            style={{ width: `${Math.max(playerRatio * 100, 3)}%` }}
          />
        </div>
      </div>

      {/* ─── Buy-in Range ─────────────────────────────── */}
      <div className="flex items-center justify-between text-[10px] text-poker-text-muted mb-4">
        <span>Buy-in: {table.minBuyIn.toLocaleString()} – {table.maxBuyIn.toLocaleString()}</span>
      </div>

      {/* ─── Join Button ──────────────────────────────── */}
      <button
        disabled={isFull}
        onClick={(e) => {
          e.stopPropagation();
          navigate(`/table/${table.id}`);
        }}
        className={`
          w-full flex items-center justify-center gap-2 py-2.5 rounded-xl
          text-xs font-bold uppercase tracking-wider
          transition-all duration-300
          ${isFull
            ? 'bg-poker-bg-700 text-poker-text-muted cursor-not-allowed'
            : isWaiting
              ? `bg-poker-emerald/10 text-poker-emerald border border-poker-emerald/25 
                 hover:bg-poker-emerald/20 hover:${capacityGlow}
                 group-hover:shadow-neon-emerald`
              : `bg-poker-cyan/10 text-poker-cyan border border-poker-cyan/25
                 hover:bg-poker-cyan/20
                 group-hover:shadow-neon-cyan`
          }
        `}
      >
        {isFull ? (
          'Table Full'
        ) : isWaiting ? (
          <>
            Be the First
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform duration-200" />
          </>
        ) : (
          <>
            Join Table
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform duration-200" />
          </>
        )}
      </button>
    </div>
  );
}
