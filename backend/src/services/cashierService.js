/**
 * Cashier Service — Chip Ledger Business Logic
 *
 * All chip modifications use Prisma's interactive transactions
 * to ensure atomicity: the User balance update and Transaction
 * log entry are created in a single database transaction.
 */

const prisma = require('../config/db');

class ServiceError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

/**
 * Add chips to a player's balance.
 * Creates an auditable transaction log entry.
 */
async function addChips({ adminId, playerId, amount, note }) {
  return prisma.$transaction(async (tx) => {
    const player = await tx.user.findUnique({ where: { id: playerId } });
    if (!player) throw new ServiceError('Player not found', 404);

    const balanceBefore = player.chipBalance;
    const balanceAfter = balanceBefore + amount;

    // Update player balance
    const updatedPlayer = await tx.user.update({
      where: { id: playerId },
      data: { chipBalance: balanceAfter },
    });

    // Create transaction log
    const transaction = await tx.transaction.create({
      data: {
        type: 'ADD',
        amount,
        balanceBefore,
        balanceAfter,
        note: note || `Admin added ${amount} chips`,
        adminId,
        playerId,
      },
    });

    return {
      transactionId: transaction.id,
      playerId: updatedPlayer.id,
      username: updatedPlayer.username,
      balanceBefore,
      balanceAfter,
      amountAdded: amount,
    };
  });
}

/**
 * Remove chips from a player's balance.
 * Validates sufficient balance before removal.
 */
async function removeChips({ adminId, playerId, amount, note }) {
  return prisma.$transaction(async (tx) => {
    const player = await tx.user.findUnique({ where: { id: playerId } });
    if (!player) throw new ServiceError('Player not found', 404);

    if (player.chipBalance < amount) {
      throw new ServiceError(
        `Insufficient balance. Player has ${player.chipBalance} chips, attempted to remove ${amount}.`,
        400
      );
    }

    const balanceBefore = player.chipBalance;
    const balanceAfter = balanceBefore - amount;

    const updatedPlayer = await tx.user.update({
      where: { id: playerId },
      data: { chipBalance: balanceAfter },
    });

    const transaction = await tx.transaction.create({
      data: {
        type: 'REMOVE',
        amount,
        balanceBefore,
        balanceAfter,
        note: note || `Admin removed ${amount} chips`,
        adminId,
        playerId,
      },
    });

    return {
      transactionId: transaction.id,
      playerId: updatedPlayer.id,
      username: updatedPlayer.username,
      balanceBefore,
      balanceAfter,
      amountRemoved: amount,
    };
  });
}

/**
 * Get a player's current chip balance.
 */
async function getPlayerBalance(playerId) {
  const player = await prisma.user.findUnique({
    where: { id: playerId },
    select: {
      id: true,
      username: true,
      chipBalance: true,
    },
  });

  if (!player) throw new ServiceError('Player not found', 404);

  return player;
}

/**
 * Get a player's transaction history.
 */
async function getTransactionHistory(playerId, limit = 50) {
  const transactions = await prisma.transaction.findMany({
    where: { playerId },
    orderBy: { createdAt: 'desc' },
    take: limit,
    include: {
      admin: {
        select: { id: true, username: true },
      },
    },
  });

  return transactions;
}

module.exports = {
  addChips,
  removeChips,
  getPlayerBalance,
  getTransactionHistory,
};
