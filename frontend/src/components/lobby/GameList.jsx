import React, { useState, useEffect, useCallback } from 'react';
import {
  Filter,
  LayoutGrid,
  LayoutList,
  Users,
  TrendingUp,
  Sparkles,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import GameCard from './GameCard';
import usePokerSocket from '../../hooks/usePokerSocket';

const API_BASE = '/api';

const GAME_TYPE_FILTERS = ['All', 'Texas Hold\'em', 'Omaha', 'Short Deck', 'Omaha Hi-Lo'];
const STAKE_FILTERS = ['All Stakes', 'Micro (5-20)', 'Low (25-100)', 'Mid (100-400)', 'High (400+)'];

/**
 * Normalize backend table data to the format expected by GameCard and the list view.
 */
function normalizeTable(raw) {
  const playerCount = raw.playerCount ?? 0;
  const maxPlayers = raw.maxPlayers ?? 9;
  const bb = raw.stakes?.bigBlind ?? 0;
  const sb = raw.stakes?.smallBlind ?? 0;
  const gameTypeLabel = raw.gameType === 'texas_holdem' ? 'Texas Hold\'em'
    : raw.gameType === 'omaha' ? 'Omaha'
      : raw.gameType === 'omaha_hi_lo' ? 'Omaha Hi-Lo'
        : raw.gameType === 'short_deck' ? 'Short Deck'
          : raw.gameType || 'Texas Hold\'em';

  return {
    id: raw.id,
    name: raw.name,
    gameType: gameTypeLabel,
    stakes: {
      small: sb,
      big: bb,
      display: `${sb}/${bb}`,
    },
    players: playerCount,
    maxPlayers,
    features: raw.features || [],
    status: playerCount >= maxPlayers ? 'full' : 'active',
    avgPot: 0, // Would come from analytics
    handsPerHour: 0, // Would come from analytics
    minBuyIn: raw.minBuyIn,
    maxBuyIn: raw.maxBuyIn,
  };
}

export default function GameList() {
  const [viewMode, setViewMode] = useState('grid');
  const [gameTypeFilter, setGameTypeFilter] = useState('All');
  const [stakeFilter, setStakeFilter] = useState('All Stakes');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const { subscribe } = usePokerSocket();

  // ─── Fetch tables from backend ──────────────────────────
  const fetchTables = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/tables`);
      const data = await res.json();
      if (data.success) {
        setTables(data.data.map(normalizeTable));
      }
    } catch (err) {
      console.error('Failed to fetch tables:', err);
      setError('Could not load tables. Make sure the server is running.');
    } finally {
      setLoading(false);
    }
  }, []);

  // ─── Initial load ───────────────────────────────────────
  useEffect(() => {
    setLoading(true);
    fetchTables();
  }, [fetchTables]);

  // ─── Real-time updates from socket ──────────────────────
  useEffect(() => {
    const unsub = subscribe('tables_updated', (data) => {
      if (data.tables) {
        setTables(data.tables.map(normalizeTable));
      }
    });
    return unsub;
  }, [subscribe]);

  // Filter tables
  const filteredTables = tables.filter((table) => {
    if (gameTypeFilter !== 'All' && table.gameType !== gameTypeFilter) return false;
    if (stakeFilter !== 'All Stakes') {
      const bb = table.stakes.big;
      switch (stakeFilter) {
        case 'Micro (5-20)': if (bb > 20) return false; break;
        case 'Low (25-100)': if (bb < 25 || bb > 100) return false; break;
        case 'Mid (100-400)': if (bb < 100 || bb > 400) return false; break;
        case 'High (400+)': if (bb < 400) return false; break;
      }
    }
    return true;
  });

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchTables().finally(() => setIsRefreshing(false));
  };

  // Stats
  const totalPlayers = tables.reduce((sum, t) => sum + t.players, 0);
  const totalTables = tables.length;
  const activeTables = tables.filter((t) => t.status === 'active').length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ─── Page Header ──────────────────────────────────── */}
      <div>
        <h1 className="text-2xl font-bold text-poker-text-primary tracking-tight">
          Game Lobby
        </h1>
        <p className="text-sm text-poker-text-muted mt-1">
          Find your table and start playing
        </p>
      </div>

      {/* ─── Live Stats Bar ───────────────────────────────── */}
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex items-center gap-6 flex-wrap">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-poker-emerald shadow-neon-emerald animate-pulse-slow" />
            <span className="text-sm text-poker-text-secondary">
              <span className="font-semibold text-poker-text-primary">{totalPlayers}</span> players online
            </span>
          </div>
          <div className="flex items-center gap-2 text-sm text-poker-text-secondary">
            <Sparkles className="w-3.5 h-3.5 text-poker-cyan" />
            <span className="font-semibold text-poker-text-primary">{activeTables}</span> active tables
          </div>
          <div className="flex items-center gap-2 text-sm text-poker-text-secondary">
            <TrendingUp className="w-3.5 h-3.5 text-poker-emerald" />
            <span className="font-semibold text-poker-text-primary">{totalTables}</span> total tables
          </div>
        </div>
      </div>

      {/* ─── Filter Bar ───────────────────────────────────── */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="w-4 h-4 text-poker-text-muted" />

          {/* Game Type Filter */}
          <div className="flex items-center gap-1 bg-poker-bg-800 rounded-xl p-1 border border-white/[0.06]">
            {GAME_TYPE_FILTERS.map((type) => (
              <button
                key={type}
                onClick={() => setGameTypeFilter(type)}
                className={`
                  px-3 py-1.5 rounded-lg text-xs font-medium
                  transition-all duration-200
                  ${gameTypeFilter === type
                    ? 'bg-poker-cyan/15 text-poker-cyan shadow-[inset_0_0_0_1px_rgba(0,229,255,0.25)]'
                    : 'text-poker-text-secondary hover:text-poker-text-primary hover:bg-white/[0.04]'
                  }
                `}
              >
                {type}
              </button>
            ))}
          </div>

          {/* Stake Filter */}
          <select
            value={stakeFilter}
            onChange={(e) => setStakeFilter(e.target.value)}
            className="
              px-3 py-2 rounded-xl text-xs font-medium
              bg-poker-bg-800 border border-white/[0.06]
              text-poker-text-secondary
              focus:outline-none focus:border-poker-cyan-border
              transition-all duration-200
              cursor-pointer
            "
          >
            {STAKE_FILTERS.map((stake) => (
              <option key={stake} value={stake}>{stake}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          {/* Refresh */}
          <button
            onClick={handleRefresh}
            className="
              w-9 h-9 rounded-xl bg-poker-bg-800 border border-white/[0.06]
              flex items-center justify-center
              text-poker-text-secondary hover:text-poker-text-primary hover:border-poker-cyan-border
              transition-all duration-200
            "
            title="Refresh tables"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          </button>

          {/* View Mode Toggle */}
          <div className="flex items-center gap-1 bg-poker-bg-800 rounded-xl p-1 border border-white/[0.06]">
            <button
              onClick={() => setViewMode('grid')}
              className={`
                w-8 h-8 rounded-lg flex items-center justify-center
                transition-all duration-200
                ${viewMode === 'grid'
                  ? 'bg-poker-cyan/15 text-poker-cyan'
                  : 'text-poker-text-muted hover:text-poker-text-primary'
                }
              `}
              title="Grid view"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`
                w-8 h-8 rounded-lg flex items-center justify-center
                transition-all duration-200
                ${viewMode === 'list'
                  ? 'bg-poker-cyan/15 text-poker-cyan'
                  : 'text-poker-text-muted hover:text-poker-text-primary'
                }
              `}
              title="List view"
            >
              <LayoutList className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* ─── Table List / Grid ────────────────────────────── */}
      {filteredTables.length === 0 ? (
        <div className="glass-panel p-12 text-center">
          <Users className="w-12 h-12 text-poker-text-muted mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-poker-text-primary">No tables found</h3>
          <p className="text-sm text-poker-text-muted mt-1">
            Try adjusting your filters or check back later.
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
          {filteredTables.map((table, index) => (
            <GameCard key={table.id} table={table} index={index} />
          ))}
        </div>
      ) : (
        /* ─── List View ────────────────────────────────── */
        <div className="glass-panel overflow-hidden">
          {/* Table Header */}
          <div className="grid grid-cols-[2fr_1fr_1fr_1fr_1fr_auto] gap-4 px-5 py-3 border-b border-white/[0.06] text-[11px] text-poker-text-muted uppercase tracking-wider font-semibold">
            <span>Table</span>
            <span>Game</span>
            <span>Stakes</span>
            <span>Players</span>
            <span>Avg Pot</span>
            <span className="text-right">Action</span>
          </div>

          {/* Table Rows */}
          {filteredTables.map((table, index) => (
            <div
              key={table.id}
              className="
                grid grid-cols-[2fr_1fr_1fr_1fr_1fr_auto] gap-4 items-center
                px-5 py-3.5 border-b border-white/[0.03]
                hover:bg-white/[0.02] transition-colors duration-150
                animate-fade-in
              "
              style={{ animationDelay: `${index * 50}ms` }}
            >
              {/* Table Name + Features */}
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-poker-text-primary">{table.name}</span>
                  {table.status === 'waiting' && (
                    <span className="badge-cyan text-[9px]">New</span>
                  )}
                </div>
                {table.features.length > 0 && (
                  <div className="flex items-center gap-1.5 mt-1">
                    {table.features.map((f) => {
                      const badgeClass = f === 'bounty' ? 'badge-red'
                        : f === 'cap_limit' ? 'badge-purple'
                          : f === 're_entry' ? 'badge-amber'
                            : 'badge-cyan';
                      return (
                        <span key={f} className={`${badgeClass} text-[9px] py-0`}>
                          {f.replace('_', '-')}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Game Type */}
              <span className="text-sm text-poker-text-secondary">{table.gameType}</span>

              {/* Stakes */}
              <span className="text-sm font-mono font-semibold text-poker-emerald">
                {table.stakes.display}
              </span>

              {/* Players */}
              <div className="flex items-center gap-2">
                <div className="w-16 h-1.5 rounded-full bg-poker-bg-900 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${table.players === table.maxPlayers
                      ? 'bg-poker-red'
                      : table.players > table.maxPlayers * 0.7
                        ? 'bg-poker-amber'
                        : 'bg-poker-emerald'
                      }`}
                    style={{ width: `${(table.players / table.maxPlayers) * 100}%` }}
                  />
                </div>
                <span className="text-xs text-poker-text-secondary font-mono">
                  {table.players}/{table.maxPlayers}
                </span>
              </div>

              {/* Avg Pot */}
              <span className="text-sm text-poker-text-secondary font-mono">
                {table.avgPot > 0 ? table.avgPot.toLocaleString() : '—'}
              </span>

              {/* Action */}
              <button
                disabled={table.status === 'full'}
                className={`
                  px-4 py-1.5 rounded-lg text-xs font-semibold
                  transition-all duration-200
                  ${table.status === 'full'
                    ? 'bg-poker-bg-700 text-poker-text-muted cursor-not-allowed'
                    : table.status === 'waiting'
                      ? 'bg-poker-emerald/15 text-poker-emerald border border-poker-emerald/30 hover:bg-poker-emerald/25 hover:shadow-neon-emerald'
                      : 'bg-poker-cyan/15 text-poker-cyan border border-poker-cyan/30 hover:bg-poker-cyan/25 hover:shadow-neon-cyan'
                  }
                `}
              >
                {table.status === 'full' ? 'Full' : table.status === 'waiting' ? 'Be First!' : 'Join'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
