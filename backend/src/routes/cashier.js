/**
 * Cashier Routes — Admin Chip Management
 *
 * Endpoints for managing player chip balances.
 * All chip-modification routes are admin-only.
 * Balance viewing is available to any authenticated user.
 */

const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/rbac');
const cashierService = require('../services/cashierService');

/**
 * POST /api/cashier/add-chips
 * Admin-only: Add chips to a player's balance.
 *
 * Body: { playerId: string, amount: number, note?: string }
 */
router.post('/add-chips', authenticate, authorize('ADMIN'), async (req, res) => {
  try {
    const { playerId, amount, note } = req.body;

    if (!playerId || !amount) {
      return res.status(400).json({
        error: 'Validation error',
        message: 'playerId and amount are required.',
      });
    }

    if (typeof amount !== 'number' || amount <= 0 || !Number.isInteger(amount)) {
      return res.status(400).json({
        error: 'Validation error',
        message: 'Amount must be a positive integer.',
      });
    }

    const result = await cashierService.addChips({
      adminId: req.user.id,
      playerId,
      amount,
      note,
    });

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('❌ Add chips error:', error);
    res.status(error.statusCode || 500).json({
      error: error.message || 'Internal server error',
    });
  }
});

/**
 * POST /api/cashier/remove-chips
 * Admin-only: Remove chips from a player's balance.
 *
 * Body: { playerId: string, amount: number, note?: string }
 */
router.post('/remove-chips', authenticate, authorize('ADMIN'), async (req, res) => {
  try {
    const { playerId, amount, note } = req.body;

    if (!playerId || !amount) {
      return res.status(400).json({
        error: 'Validation error',
        message: 'playerId and amount are required.',
      });
    }

    if (typeof amount !== 'number' || amount <= 0 || !Number.isInteger(amount)) {
      return res.status(400).json({
        error: 'Validation error',
        message: 'Amount must be a positive integer.',
      });
    }

    const result = await cashierService.removeChips({
      adminId: req.user.id,
      playerId,
      amount,
      note,
    });

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('❌ Remove chips error:', error);
    res.status(error.statusCode || 500).json({
      error: error.message || 'Internal server error',
    });
  }
});

/**
 * GET /api/cashier/balance/:playerId
 * Authenticated: Get a player's current chip balance.
 */
router.get('/balance/:playerId', authenticate, async (req, res) => {
  try {
    const { playerId } = req.params;
    const balance = await cashierService.getPlayerBalance(playerId);

    res.json({
      success: true,
      data: balance,
    });
  } catch (error) {
    console.error('❌ Get balance error:', error);
    res.status(error.statusCode || 500).json({
      error: error.message || 'Internal server error',
    });
  }
});

/**
 * GET /api/cashier/transactions/:playerId
 * Authenticated: Get a player's transaction history.
 */
router.get('/transactions/:playerId', authenticate, async (req, res) => {
  try {
    const { playerId } = req.params;
    const limit = parseInt(req.query.limit) || 50;
    const transactions = await cashierService.getTransactionHistory(playerId, limit);

    res.json({
      success: true,
      data: transactions,
    });
  } catch (error) {
    console.error('❌ Get transactions error:', error);
    res.status(error.statusCode || 500).json({
      error: error.message || 'Internal server error',
    });
  }
});

module.exports = router;
