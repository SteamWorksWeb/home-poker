/**
 * Admin Routes — Table & User Management
 *
 * All endpoints are protected by authenticate + authorize('ADMIN') middleware.
 * Table mutations emit TABLES_UPDATED via Socket.io to refresh all lobby UIs.
 */

const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/rbac');
const gameService = require('../services/gameService');
const prisma = require('../config/db');
const { SOCKET_EVENTS } = require('../socket/events');

// ─── Table Management ──────────────────────────────────────────

/**
 * GET /api/admin/tables
 * Get all active tables with full details for admin management.
 */
router.get('/tables', authenticate, authorize('ADMIN'), (req, res) => {
    try {
        const tables = gameService.getActiveTables();
        res.json({ success: true, data: tables });
    } catch (error) {
        console.error('❌ Admin get tables error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

/**
 * POST /api/admin/tables
 * Create a new poker table dynamically.
 *
 * Body: {
 *   name: string (required),
 *   gameType: "texas_holdem" (default),
 *   limitType: "NoLimit" | "Limit" (default "NoLimit"),
 *   smallBlind: number (required),
 *   bigBlind: number (required),
 *   maxPlayers: number (2-10, default 9)
 * }
 */
router.post('/tables', authenticate, authorize('ADMIN'), (req, res) => {
    try {
        const { name, gameType, limitType, smallBlind, bigBlind, maxPlayers } = req.body;

        const table = gameService.createTable({
            name,
            gameType: gameType || 'texas_holdem',
            limitType: limitType || 'NoLimit',
            smallBlind,
            bigBlind,
            maxPlayers: maxPlayers || 9,
        });

        // ─── Broadcast to lobby ──────────────────────────
        const io = req.app.get('io');
        if (io) {
            const tables = gameService.getActiveTables();
            io.to('lobby').emit(SOCKET_EVENTS.TABLES_UPDATED, { tables });
        }

        res.status(201).json({ success: true, data: table });
    } catch (error) {
        console.error('❌ Admin create table error:', error);
        res.status(400).json({ error: error.message });
    }
});

/**
 * DELETE /api/admin/tables/:id
 * Close/delete a table. All players are removed, game state is discarded.
 */
router.delete('/tables/:id', authenticate, authorize('ADMIN'), (req, res) => {
    try {
        const { id } = req.params;

        // Notify players at the table that it's closing
        const io = req.app.get('io');
        if (io) {
            io.to(`table:${id}`).emit('table_closing', {
                message: 'This table has been closed by an administrator.',
            });
        }

        gameService.deleteTable(id);

        // ─── Broadcast to lobby ──────────────────────────
        if (io) {
            const tables = gameService.getActiveTables();
            io.to('lobby').emit(SOCKET_EVENTS.TABLES_UPDATED, { tables });
            // Also notify anyone still in the table room
            io.to(`table:${id}`).emit(SOCKET_EVENTS.TABLES_UPDATED, { tables });
        }

        res.json({ success: true, message: `Table ${id} closed` });
    } catch (error) {
        console.error('❌ Admin delete table error:', error);
        res.status(error.message.includes('not found') ? 404 : 500).json({ error: error.message });
    }
});

// ─── User / Cashier Management ────────────────────────────────

/**
 * GET /api/admin/users
 * List all registered users with their chip balances and transaction counts.
 */
router.get('/users', authenticate, authorize('ADMIN'), async (req, res) => {
    try {
        const users = await prisma.user.findMany({
            select: {
                id: true,
                username: true,
                email: true,
                role: true,
                chipBalance: true,
                createdAt: true,
                _count: {
                    select: {
                        playerTransactions: true,
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
        });

        const formatted = users.map((u) => ({
            id: u.id,
            username: u.username,
            email: u.email,
            role: u.role,
            chipBalance: u.chipBalance,
            transactionCount: u._count.playerTransactions,
            createdAt: u.createdAt,
        }));

        res.json({ success: true, data: formatted });
    } catch (error) {
        console.error('❌ Admin get users error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

/**
 * GET /api/admin/users/:id
 * Get detailed info about a specific user (profile + transaction history).
 */
router.get('/users/:id', authenticate, authorize('ADMIN'), async (req, res) => {
    try {
        const { id } = req.params;

        const user = await prisma.user.findUnique({
            where: { id },
            select: {
                id: true,
                username: true,
                email: true,
                role: true,
                chipBalance: true,
                createdAt: true,
                updatedAt: true,
            },
        });

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        // Get recent transactions
        const transactions = await prisma.transaction.findMany({
            where: { playerId: id },
            orderBy: { createdAt: 'desc' },
            take: 20,
            include: {
                admin: {
                    select: { id: true, username: true },
                },
            },
        });

        res.json({
            success: true,
            data: {
                ...user,
                recentTransactions: transactions,
            },
        });
    } catch (error) {
        console.error('❌ Admin get user detail error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
