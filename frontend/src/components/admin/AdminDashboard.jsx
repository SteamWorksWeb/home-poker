/**
 * AdminDashboard — Admin Panel for Game Management
 *
 * Two tabs:
 * 1. Table Management — View/Create/Close tables
 * 2. User/Cashier — View users, Add/Remove chips
 *
 * Protected by RBAC at the route level — only accessible by ADMIN role.
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
    Settings,
    Plus,
    Trash2,
    Users,
    Coins,
    DollarSign,
    Table2,
    RefreshCw,
    ChevronLeft,
    Search,
    AlertTriangle,
    X,
    Check,
    Loader2,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import usePokerSocket from '../../hooks/usePokerSocket';

const API_BASE = '/api';
const TABS = [
    { id: 'tables', label: 'Table Management', icon: Table2 },
    { id: 'users', label: 'User / Cashier', icon: Users },
];

// ─── Chip Adjustment Modal ─────────────────────────────────────
function ChipModal({ user, onClose, onSuccess }) {
    const [amount, setAmount] = useState('');
    const [action, setAction] = useState('add'); // 'add' | 'remove'
    const [note, setNote] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        const numAmount = parseInt(amount);
        if (!numAmount || numAmount <= 0) {
            setError('Amount must be a positive integer');
            return;
        }

        setLoading(true);
        try {
            const { token } = useAuth.getState ? await Promise.resolve({ token: null }) : { token: null };
            // Get token from localStorage
            const savedToken = localStorage.getItem('poker_token');
            const endpoint = action === 'add' ? '/add-chips' : '/remove-chips';
            const res = await fetch(`${API_BASE}/cashier${endpoint}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${savedToken}`,
                },
                body: JSON.stringify({
                    playerId: user.id,
                    amount: numAmount,
                    note: note || undefined,
                }),
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.error || data.message || 'Transaction failed');

            onSuccess(data.data);
            onClose();
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
            <div className="glass-panel w-full max-w-md mx-4 p-6 animate-slide-up">
                <div className="flex items-center justify-between mb-5">
                    <h3 className="text-lg font-bold text-poker-text-primary flex items-center gap-2">
                        <Coins className="w-5 h-5 text-poker-amber" />
                        {action === 'add' ? 'Add Chips' : 'Remove Chips'}
                    </h3>
                    <button onClick={onClose} className="text-poker-text-muted hover:text-poker-text-primary transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="mb-4 p-3 rounded-xl bg-poker-bg-800 border border-white/[0.06]">
                    <p className="text-sm text-poker-text-secondary">
                        Player: <span className="font-semibold text-poker-text-primary">{user.username}</span>
                    </p>
                    <p className="text-sm text-poker-text-secondary mt-1">
                        Current Balance: <span className="font-semibold text-poker-amber">{user.chipBalance?.toLocaleString() ?? 0}</span>
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Action Toggle */}
                    <div className="flex items-center gap-2 bg-poker-bg-800 rounded-xl p-1 border border-white/[0.06]">
                        <button
                            type="button"
                            onClick={() => setAction('add')}
                            className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${action === 'add'
                                    ? 'bg-poker-emerald/15 text-poker-emerald shadow-[inset_0_0_0_1px_rgba(52,211,153,0.25)]'
                                    : 'text-poker-text-secondary hover:text-poker-text-primary'
                                }`}
                        >
                            Add
                        </button>
                        <button
                            type="button"
                            onClick={() => setAction('remove')}
                            className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${action === 'remove'
                                    ? 'bg-poker-red/15 text-poker-red shadow-[inset_0_0_0_1px_rgba(239,68,68,0.25)]'
                                    : 'text-poker-text-secondary hover:text-poker-text-primary'
                                }`}
                        >
                            Remove
                        </button>
                    </div>

                    {/* Amount */}
                    <div>
                        <label className="block text-xs text-poker-text-muted mb-1.5 font-medium uppercase tracking-wider">
                            Amount
                        </label>
                        <input
                            type="number"
                            min="1"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            placeholder="Enter chip amount..."
                            className="w-full px-4 py-2.5 rounded-xl bg-poker-bg-800 border border-white/[0.06] text-sm text-poker-text-primary placeholder:text-poker-text-muted focus:outline-none focus:border-poker-cyan-border focus:shadow-[0_0_0_3px_rgba(0,229,255,0.08)] transition-all duration-200"
                        />
                    </div>

                    {/* Note */}
                    <div>
                        <label className="block text-xs text-poker-text-muted mb-1.5 font-medium uppercase tracking-wider">
                            Note (optional)
                        </label>
                        <input
                            type="text"
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            placeholder="Reason for adjustment..."
                            className="w-full px-4 py-2.5 rounded-xl bg-poker-bg-800 border border-white/[0.06] text-sm text-poker-text-primary placeholder:text-poker-text-muted focus:outline-none focus:border-poker-cyan-border focus:shadow-[0_0_0_3px_rgba(0,229,255,0.08)] transition-all duration-200"
                        />
                    </div>

                    {error && (
                        <div className="flex items-center gap-2 p-3 rounded-xl bg-poker-red/10 border border-poker-red/20 text-sm text-poker-red">
                            <AlertTriangle className="w-4 h-4 shrink-0" />
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className={`w-full py-2.5 rounded-xl text-sm font-bold transition-all duration-200 flex items-center justify-center gap-2 ${action === 'add'
                                ? 'bg-poker-emerald/15 text-poker-emerald border border-poker-emerald/30 hover:bg-poker-emerald/25 hover:shadow-neon-emerald'
                                : 'bg-poker-red/15 text-poker-red border border-poker-red/30 hover:bg-poker-red/25 hover:shadow-neon-red'
                            } disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                        {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                        {action === 'add' ? 'Add Chips' : 'Remove Chips'}
                    </button>
                </form>
            </div>
        </div>
    );
}

// ─── Create Table Modal ────────────────────────────────────────
function CreateTableModal({ onClose, onSuccess }) {
    const [name, setName] = useState('');
    const [limitType, setLimitType] = useState('NoLimit');
    const [smallBlind, setSmallBlind] = useState('');
    const [bigBlind, setBigBlind] = useState('');
    const [maxPlayers, setMaxPlayers] = useState(9);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!name.trim()) { setError('Table name is required'); return; }
        if (!smallBlind || !bigBlind) { setError('Blind amounts are required'); return; }

        setLoading(true);
        try {
            const savedToken = localStorage.getItem('poker_token');
            const res = await fetch(`${API_BASE}/admin/tables`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${savedToken}`,
                },
                body: JSON.stringify({
                    name: name.trim(),
                    limitType,
                    smallBlind: parseInt(smallBlind),
                    bigBlind: parseInt(bigBlind),
                    maxPlayers: parseInt(maxPlayers),
                }),
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to create table');

            onSuccess(data.data);
            onClose();
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
            <div className="glass-panel w-full max-w-lg mx-4 p-6 animate-slide-up">
                <div className="flex items-center justify-between mb-5">
                    <h3 className="text-lg font-bold text-poker-text-primary flex items-center gap-2">
                        <Plus className="w-5 h-5 text-poker-cyan" />
                        Create New Table
                    </h3>
                    <button onClick={onClose} className="text-poker-text-muted hover:text-poker-text-primary transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Table Name */}
                    <div>
                        <label className="block text-xs text-poker-text-muted mb-1.5 font-medium uppercase tracking-wider">
                            Table Name
                        </label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="e.g., High Roller Suite"
                            className="w-full px-4 py-2.5 rounded-xl bg-poker-bg-800 border border-white/[0.06] text-sm text-poker-text-primary placeholder:text-poker-text-muted focus:outline-none focus:border-poker-cyan-border transition-all"
                        />
                    </div>

                    {/* Limit Type */}
                    <div>
                        <label className="block text-xs text-poker-text-muted mb-1.5 font-medium uppercase tracking-wider">
                            Game Type
                        </label>
                        <div className="flex items-center gap-2 bg-poker-bg-800 rounded-xl p-1 border border-white/[0.06]">
                            <button
                                type="button"
                                onClick={() => setLimitType('NoLimit')}
                                className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-all ${limitType === 'NoLimit'
                                        ? 'bg-poker-cyan/15 text-poker-cyan shadow-[inset_0_0_0_1px_rgba(0,229,255,0.25)]'
                                        : 'text-poker-text-secondary hover:text-poker-text-primary'
                                    }`}
                            >
                                No Limit
                            </button>
                            <button
                                type="button"
                                onClick={() => setLimitType('Limit')}
                                className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-all ${limitType === 'Limit'
                                        ? 'bg-poker-cyan/15 text-poker-cyan shadow-[inset_0_0_0_1px_rgba(0,229,255,0.25)]'
                                        : 'text-poker-text-secondary hover:text-poker-text-primary'
                                    }`}
                            >
                                Limit
                            </button>
                        </div>
                    </div>

                    {/* Stakes Row */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs text-poker-text-muted mb-1.5 font-medium uppercase tracking-wider">
                                Small Blind
                            </label>
                            <input
                                type="number"
                                min="1"
                                value={smallBlind}
                                onChange={(e) => setSmallBlind(e.target.value)}
                                placeholder="5"
                                className="w-full px-4 py-2.5 rounded-xl bg-poker-bg-800 border border-white/[0.06] text-sm text-poker-text-primary placeholder:text-poker-text-muted focus:outline-none focus:border-poker-cyan-border transition-all"
                            />
                        </div>
                        <div>
                            <label className="block text-xs text-poker-text-muted mb-1.5 font-medium uppercase tracking-wider">
                                Big Blind
                            </label>
                            <input
                                type="number"
                                min="1"
                                value={bigBlind}
                                onChange={(e) => setBigBlind(e.target.value)}
                                placeholder="10"
                                className="w-full px-4 py-2.5 rounded-xl bg-poker-bg-800 border border-white/[0.06] text-sm text-poker-text-primary placeholder:text-poker-text-muted focus:outline-none focus:border-poker-cyan-border transition-all"
                            />
                        </div>
                    </div>

                    {/* Max Players */}
                    <div>
                        <label className="block text-xs text-poker-text-muted mb-1.5 font-medium uppercase tracking-wider">
                            Max Players
                        </label>
                        <div className="flex items-center gap-2 bg-poker-bg-800 rounded-xl p-1 border border-white/[0.06]">
                            {[2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                                <button
                                    key={n}
                                    type="button"
                                    onClick={() => setMaxPlayers(n)}
                                    className={`w-9 h-9 rounded-lg text-xs font-medium transition-all ${maxPlayers === n
                                            ? 'bg-poker-cyan/15 text-poker-cyan shadow-[inset_0_0_0_1px_rgba(0,229,255,0.25)]'
                                            : 'text-poker-text-secondary hover:text-poker-text-primary'
                                        }`}
                                >
                                    {n}
                                </button>
                            ))}
                        </div>
                    </div>

                    {error && (
                        <div className="flex items-center gap-2 p-3 rounded-xl bg-poker-red/10 border border-poker-red/20 text-sm text-poker-red">
                            <AlertTriangle className="w-4 h-4 shrink-0" />
                            {error}
                        </div>
                    )}

                    <div className="flex items-center gap-3 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 py-2.5 rounded-xl text-sm font-medium text-poker-text-secondary border border-white/[0.06] hover:bg-white/[0.04] transition-all"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="flex-1 py-2.5 rounded-xl text-sm font-bold bg-poker-cyan/15 text-poker-cyan border border-poker-cyan/30 hover:bg-poker-cyan/25 hover:shadow-neon-cyan transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                            Create Table
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

// ─── Delete Confirm Modal ──────────────────────────────────────
function DeleteConfirmModal({ table, onClose, onConfirm }) {
    const [loading, setLoading] = useState(false);

    const handleDelete = async () => {
        setLoading(true);
        try {
            await onConfirm(table.id);
            onClose();
        } catch {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
            <div className="glass-panel w-full max-w-sm mx-4 p-6 animate-slide-up">
                <div className="flex items-center justify-center w-12 h-12 rounded-full bg-poker-red/10 border border-poker-red/20 mx-auto mb-4">
                    <AlertTriangle className="w-6 h-6 text-poker-red" />
                </div>
                <h3 className="text-lg font-bold text-poker-text-primary text-center mb-2">Close Table</h3>
                <p className="text-sm text-poker-text-secondary text-center mb-6">
                    Are you sure you want to close <span className="font-semibold text-poker-text-primary">"{table.name}"</span>?
                    All players will be disconnected and game state will be lost.
                </p>
                <div className="flex items-center gap-3">
                    <button
                        onClick={onClose}
                        className="flex-1 py-2.5 rounded-xl text-sm font-medium text-poker-text-secondary border border-white/[0.06] hover:bg-white/[0.04] transition-all"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleDelete}
                        disabled={loading}
                        className="flex-1 py-2.5 rounded-xl text-sm font-bold bg-poker-red/15 text-poker-red border border-poker-red/30 hover:bg-poker-red/25 hover:shadow-neon-red transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                        {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                        Close Table
                    </button>
                </div>
            </div>
        </div>
    );
}

// ─── Main Admin Dashboard ──────────────────────────────────────
export default function AdminDashboard() {
    const { user, token } = useAuth();
    const [activeTab, setActiveTab] = useState('tables');

    // Tables state
    const [tables, setTables] = useState([]);
    const [tablesLoading, setTablesLoading] = useState(true);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null);

    // Users state
    const [users, setUsers] = useState([]);
    const [usersLoading, setUsersLoading] = useState(true);
    const [chipTarget, setChipTarget] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');

    // Socket for real-time updates
    const { subscribe } = usePokerSocket();

    // ─── Fetch Tables ─────────────────────────────────────
    const fetchTables = useCallback(async () => {
        try {
            const savedToken = localStorage.getItem('poker_token');
            const res = await fetch(`${API_BASE}/admin/tables`, {
                headers: { Authorization: `Bearer ${savedToken}` },
            });
            const data = await res.json();
            if (data.success) setTables(data.data);
        } catch (err) {
            console.error('Failed to fetch tables:', err);
        } finally {
            setTablesLoading(false);
        }
    }, []);

    // ─── Fetch Users ──────────────────────────────────────
    const fetchUsers = useCallback(async () => {
        try {
            const savedToken = localStorage.getItem('poker_token');
            const res = await fetch(`${API_BASE}/admin/users`, {
                headers: { Authorization: `Bearer ${savedToken}` },
            });
            const data = await res.json();
            if (data.success) setUsers(data.data);
        } catch (err) {
            console.error('Failed to fetch users:', err);
        } finally {
            setUsersLoading(false);
        }
    }, []);

    // ─── Initial Load ─────────────────────────────────────
    useEffect(() => {
        fetchTables();
        fetchUsers();
    }, [fetchTables, fetchUsers]);

    // ─── Real-time lobby updates ──────────────────────────
    useEffect(() => {
        const unsub = subscribe('tables_updated', (data) => {
            if (data.tables) setTables(data.tables);
        });
        return unsub;
    }, [subscribe]);

    // ─── Delete Table ─────────────────────────────────────
    const handleDeleteTable = async (tableId) => {
        try {
            const savedToken = localStorage.getItem('poker_token');
            const res = await fetch(`${API_BASE}/admin/tables/${tableId}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${savedToken}` },
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to delete table');
            setTables((prev) => prev.filter((t) => t.id !== tableId));
        } catch (err) {
            console.error('Failed to delete table:', err);
        }
    };

    // ─── Chip adjustment callback ─────────────────────────
    const handleChipSuccess = (result) => {
        // Refresh user list to get updated balances
        fetchUsers();
    };

    // Filter users
    const filteredUsers = users.filter((u) =>
        !searchQuery || u.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.email.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="space-y-6 animate-fade-in">
            {/* ─── Page Header ────────────────────────────────── */}
            <div>
                <h1 className="text-2xl font-bold text-poker-text-primary tracking-tight flex items-center gap-3">
                    <Settings className="w-6 h-6 text-poker-cyan" />
                    Admin Dashboard
                </h1>
                <p className="text-sm text-poker-text-muted mt-1">
                    Manage tables, players, and chip balances
                </p>
            </div>

            {/* ─── Tab Navigation ─────────────────────────────── */}
            <div className="flex items-center gap-2 bg-poker-bg-800 rounded-xl p-1 border border-white/[0.06] w-fit">
                {TABS.map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${activeTab === tab.id
                                ? 'bg-poker-cyan/15 text-poker-cyan shadow-[inset_0_0_0_1px_rgba(0,229,255,0.25)]'
                                : 'text-poker-text-secondary hover:text-poker-text-primary'
                            }`}
                    >
                        <tab.icon className="w-4 h-4" />
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* ─── TAB: Table Management ──────────────────────── */}
            {activeTab === 'tables' && (
                <div className="space-y-4">
                    {/* Header + Create Button */}
                    <div className="flex items-center justify-between">
                        <h2 className="text-lg font-bold text-poker-text-primary flex items-center gap-2">
                            <Table2 className="w-5 h-5 text-poker-cyan" />
                            Active Tables
                            <span className="text-sm font-normal text-poker-text-muted">({tables.length})</span>
                        </h2>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={fetchTables}
                                className="w-9 h-9 rounded-xl bg-poker-bg-800 border border-white/[0.06] flex items-center justify-center text-poker-text-secondary hover:text-poker-text-primary hover:border-poker-cyan-border transition-all"
                                title="Refresh"
                            >
                                <RefreshCw className="w-4 h-4" />
                            </button>
                            <button
                                onClick={() => setShowCreateModal(true)}
                                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-poker-cyan/15 text-poker-cyan border border-poker-cyan/30 hover:bg-poker-cyan/25 hover:shadow-neon-cyan text-sm font-semibold transition-all"
                            >
                                <Plus className="w-4 h-4" />
                                New Table
                            </button>
                        </div>
                    </div>

                    {/* Tables List */}
                    {tablesLoading ? (
                        <div className="glass-panel p-12 text-center">
                            <Loader2 className="w-8 h-8 text-poker-text-muted mx-auto mb-3 animate-spin" />
                            <p className="text-sm text-poker-text-muted">Loading tables...</p>
                        </div>
                    ) : tables.length === 0 ? (
                        <div className="glass-panel p-12 text-center">
                            <Table2 className="w-12 h-12 text-poker-text-muted mx-auto mb-4" />
                            <h3 className="text-lg font-semibold text-poker-text-primary">No tables yet</h3>
                            <p className="text-sm text-poker-text-muted mt-1 mb-4">
                                Create your first table to get started.
                            </p>
                            <button
                                onClick={() => setShowCreateModal(true)}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-poker-cyan/15 text-poker-cyan border border-poker-cyan/30 hover:bg-poker-cyan/25 hover:shadow-neon-cyan text-sm font-semibold transition-all"
                            >
                                <Plus className="w-4 h-4" />
                                Create Table
                            </button>
                        </div>
                    ) : (
                        <div className="glass-panel overflow-hidden">
                            {/* Table Header */}
                            <div className="grid grid-cols-[2fr_1fr_1fr_1fr_1fr_1fr_auto] gap-4 px-5 py-3 border-b border-white/[0.06] text-[11px] text-poker-text-muted uppercase tracking-wider font-semibold">
                                <span>Name</span>
                                <span>Type</span>
                                <span>Stakes</span>
                                <span>Players</span>
                                <span>Phase</span>
                                <span>Buy-In</span>
                                <span className="text-right">Actions</span>
                            </div>

                            {/* Table Rows */}
                            {tables.map((table) => (
                                <div
                                    key={table.id}
                                    className="grid grid-cols-[2fr_1fr_1fr_1fr_1fr_1fr_auto] gap-4 items-center px-5 py-3.5 border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors duration-150"
                                >
                                    <div>
                                        <span className="text-sm font-semibold text-poker-text-primary">{table.name}</span>
                                        {table.features?.length > 0 && (
                                            <div className="flex items-center gap-1.5 mt-1">
                                                {table.features.map((f) => (
                                                    <span key={f} className="badge-cyan text-[9px]">
                                                        {f.replace('_', '-')}
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                    <span className="text-sm text-poker-text-secondary">{table.limitType || 'NoLimit'}</span>
                                    <span className="text-sm font-mono font-semibold text-poker-emerald">
                                        {table.stakes?.smallBlind}/{table.stakes?.bigBlind}
                                    </span>
                                    <div className="flex items-center gap-2">
                                        <div className="w-16 h-1.5 rounded-full bg-poker-bg-900 overflow-hidden">
                                            <div
                                                className={`h-full rounded-full transition-all duration-500 ${table.playerCount >= table.maxPlayers
                                                        ? 'bg-poker-red'
                                                        : table.playerCount > table.maxPlayers * 0.7
                                                            ? 'bg-poker-amber'
                                                            : 'bg-poker-emerald'
                                                    }`}
                                                style={{ width: `${(table.playerCount / table.maxPlayers) * 100}%` }}
                                            />
                                        </div>
                                        <span className="text-xs text-poker-text-secondary font-mono">
                                            {table.playerCount}/{table.maxPlayers}
                                        </span>
                                    </div>
                                    <span className="text-xs font-medium capitalize text-poker-text-secondary">{table.phase}</span>
                                    <span className="text-xs font-mono text-poker-text-secondary">
                                        {table.minBuyIn?.toLocaleString()} – {table.maxBuyIn?.toLocaleString()}
                                    </span>
                                    <div className="flex items-center justify-end gap-1">
                                        <button
                                            onClick={() => setDeleteTarget(table)}
                                            className="w-8 h-8 rounded-lg bg-poker-red/10 border border-poker-red/20 flex items-center justify-center text-poker-red hover:bg-poker-red/20 transition-all"
                                            title={`Close ${table.name}`}
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* ─── TAB: User / Cashier ─────────────────────────── */}
            {activeTab === 'users' && (
                <div className="space-y-4">
                    <div className="flex items-center justify-between flex-wrap gap-3">
                        <h2 className="text-lg font-bold text-poker-text-primary flex items-center gap-2">
                            <Users className="w-5 h-5 text-poker-cyan" />
                            Registered Players
                            <span className="text-sm font-normal text-poker-text-muted">({users.length})</span>
                        </h2>

                        {/* Search */}
                        <div className="relative w-full max-w-xs">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-poker-text-muted" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search by name or email..."
                                className="w-full pl-9 pr-4 py-2 rounded-xl bg-poker-bg-800 border border-white/[0.06] text-sm text-poker-text-primary placeholder:text-poker-text-muted focus:outline-none focus:border-poker-cyan-border transition-all"
                            />
                        </div>
                    </div>

                    {/* Users Table */}
                    {usersLoading ? (
                        <div className="glass-panel p-12 text-center">
                            <Loader2 className="w-8 h-8 text-poker-text-muted mx-auto mb-3 animate-spin" />
                            <p className="text-sm text-poker-text-muted">Loading users...</p>
                        </div>
                    ) : filteredUsers.length === 0 ? (
                        <div className="glass-panel p-12 text-center">
                            <Users className="w-12 h-12 text-poker-text-muted mx-auto mb-4" />
                            <h3 className="text-lg font-semibold text-poker-text-primary">
                                {searchQuery ? 'No users match your search' : 'No users registered'}
                            </h3>
                            <p className="text-sm text-poker-text-muted mt-1">
                                {searchQuery ? 'Try a different search term.' : 'Users will appear here once they register.'}
                            </p>
                        </div>
                    ) : (
                        <div className="glass-panel overflow-hidden">
                            {/* Table Header */}
                            <div className="grid grid-cols-[2fr_1.5fr_1fr_1fr_1fr_auto] gap-4 px-5 py-3 border-b border-white/[0.06] text-[11px] text-poker-text-muted uppercase tracking-wider font-semibold">
                                <span>Username</span>
                                <span>Email</span>
                                <span>Role</span>
                                <span>Transactions</span>
                                <span>Balance</span>
                                <span className="text-right">Actions</span>
                            </div>

                            {/* User Rows */}
                            {filteredUsers.map((u) => (
                                <div
                                    key={u.id}
                                    className="grid grid-cols-[2fr_1.5fr_1fr_1fr_1fr_auto] gap-4 items-center px-5 py-3.5 border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors duration-150"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-poker-cyan/20 to-poker-emerald/20 border border-poker-cyan-border flex items-center justify-center">
                                            <span className="text-poker-cyan font-bold text-xs">{u.username.charAt(0).toUpperCase()}</span>
                                        </div>
                                        <span className="text-sm font-semibold text-poker-text-primary">{u.username}</span>
                                    </div>
                                    <span className="text-sm text-poker-text-secondary truncate">{u.email}</span>
                                    <span className={`text-xs font-medium ${u.role === 'ADMIN' ? 'text-poker-cyan' : 'text-poker-text-secondary'}`}>
                                        {u.role}
                                    </span>
                                    <span className="text-sm text-poker-text-secondary font-mono">{u.transactionCount}</span>
                                    <span className="text-sm font-bold text-poker-amber font-mono">
                                        {u.chipBalance?.toLocaleString() ?? 0}
                                    </span>
                                    <div className="flex items-center justify-end gap-1">
                                        <button
                                            onClick={() => setChipTarget(u)}
                                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-poker-amber/10 text-poker-amber border border-poker-amber/20 hover:bg-poker-amber/20 transition-all"
                                        >
                                            <Coins className="w-3.5 h-3.5" />
                                            Chips
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* ─── Modals ─────────────────────────────────────── */}
            {showCreateModal && (
                <CreateTableModal
                    onClose={() => setShowCreateModal(false)}
                    onSuccess={(newTable) => {
                        setTables((prev) => [...prev, newTable]);
                    }}
                />
            )}

            {deleteTarget && (
                <DeleteConfirmModal
                    table={deleteTarget}
                    onClose={() => setDeleteTarget(null)}
                    onConfirm={async (tableId) => {
                        await handleDeleteTable(tableId);
                        return true;
                    }}
                />
            )}

            {chipTarget && (
                <ChipModal
                    user={chipTarget}
                    onClose={() => setChipTarget(null)}
                    onSuccess={handleChipSuccess}
                />
            )}
        </div>
    );
}
