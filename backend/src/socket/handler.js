/**
 * Socket.io Event Handlers
 *
 * Event-driven architecture using Socket.io rooms for table isolation.
 * Each poker table is a room — players join/leave rooms, and game state
 * updates are broadcast only to players at that table.
 *
 * START_GAME triggers the game engine to shuffle, deal, and emit
 * the new game state + private hole cards to each player's socket.
 */

const { SOCKET_EVENTS } = require('./events');
const gameService = require('../services/gameService');

/**
 * Registers all socket event listeners for a connected player.
 * @param {import('socket.io').Server} io - The Socket.io server instance
 * @param {import('socket.io').Socket} socket - The connected socket
 */
function registerSocketHandlers(io, socket) {

  // ─── Lobby ─────────────────────────────────────────────────
  socket.on(SOCKET_EVENTS.JOIN_LOBBY, (data, callback) => {
    socket.join('lobby');
    console.log(`📋 ${socket.id} joined the lobby`);

    const tables = gameService.getActiveTables();
    if (typeof callback === 'function') {
      callback({ success: true, tables });
    }
  });

  socket.on(SOCKET_EVENTS.LEAVE_LOBBY, () => {
    socket.leave('lobby');
    console.log(`📋 ${socket.id} left the lobby`);
  });

  // ─── Table Join / Leave ────────────────────────────────────
  socket.on(SOCKET_EVENTS.JOIN_TABLE, ({ tableId, playerId, buyIn, seatIndex, playerName }, callback) => {
    try {
      const result = gameService.joinTable(tableId, playerId, socket.id, buyIn, {
        seatIndex: seatIndex ?? -1,
        playerName: playerName || playerId,
      });

      socket.leave('lobby');
      socket.join(`table:${tableId}`);

      // Notify the player who joined
      if (typeof callback === 'function') {
        callback({ success: true, seat: result.seat, tableState: result.tableState });
      }

      // Broadcast updated game state to the entire room (including the new player)
      io.to(`table:${tableId}`).emit(SOCKET_EVENTS.GAME_STATE_CHANGED, result.tableState);

      // Also emit a specific table_update event for join notifications
      socket.to(`table:${tableId}`).emit(SOCKET_EVENTS.TABLE_UPDATE, {
        type: 'player_joined',
        playerId,
        playerName: playerName || playerId,
        seat: result.seat,
      });

      console.log(`🪑 ${playerName || playerId} sat at table ${tableId}, seat ${result.seat + 1}`);
    } catch (error) {
      if (typeof callback === 'function') {
        callback({ success: false, error: error.message });
      }
    }
  });

  socket.on(SOCKET_EVENTS.LEAVE_TABLE, ({ tableId, playerId }) => {
    gameService.leaveTable(tableId, playerId);
    socket.leave(`table:${tableId}`);
    socket.join('lobby');

    io.to(`table:${tableId}`).emit(SOCKET_EVENTS.TABLE_UPDATE, {
      type: 'player_left',
      playerId,
    });

    console.log(`🚪 ${playerId} left table ${tableId}`);
  });

  // ─── Game Control ─────────────────────────────────────────
  /**
   * START_GAME — Shuffle, deal, and start a new hand.
   * Any player at the table can trigger this (in a home game context).
   * The engine validates that enough players (≥2) are seated.
   */
  socket.on(SOCKET_EVENTS.START_GAME, ({ tableId }, callback) => {
    try {
      const gameState = gameService.startHand(tableId);

      // Broadcast public game state to the entire table
      io.to(`table:${tableId}`).emit(SOCKET_EVENTS.GAME_STATE_CHANGED, gameState);
      io.to(`table:${tableId}`).emit(SOCKET_EVENTS.HAND_STARTED, {
        handNumber: gameState.handNumber,
        dealerIndex: gameState.dealerIndex,
        phase: gameState.phase,
      });

      // Send each player their private hole cards
      sendHoleCardsToPlayers(io, tableId, gameState);

      if (typeof callback === 'function') {
        callback({ success: true, gameState });
      }

      console.log(`🎮 Game started at table ${tableId} — Hand #${gameState.handNumber}`);
    } catch (error) {
      if (typeof callback === 'function') {
        callback({ success: false, error: error.message });
      }
    }
  });

  /**
   * ADVANCE_PHASE — Deal next community cards (Flop/Turn/River).
   * In a real game, this would be triggered automatically when a
   * betting round completes. For now, it's manual for testing.
   */
  socket.on(SOCKET_EVENTS.ADVANCE_PHASE, ({ tableId }, callback) => {
    try {
      const gameState = gameService.advancePhase(tableId);

      io.to(`table:${tableId}`).emit(SOCKET_EVENTS.GAME_STATE_CHANGED, gameState);
      io.to(`table:${tableId}`).emit(SOCKET_EVENTS.COMMUNITY_CARDS, {
        communityCards: gameState.communityCards,
        phase: gameState.phase,
      });

      if (typeof callback === 'function') {
        callback({ success: true, gameState });
      }
    } catch (error) {
      if (typeof callback === 'function') {
        callback({ success: false, error: error.message });
      }
    }
  });

  // ─── Player Actions (Unified) ───────────────────────────────
  /**
   * PLAYER_ACTION — Unified handler for fold/check/call/raise.
   * Routes to gameService.handlePlayerAction which validates turn order,
   * processes the action, checks for betting round completion, and
   * auto-advances phases when all players have acted.
   */
  socket.on(SOCKET_EVENTS.PLAYER_ACTION, ({ tableId, playerId, action, amount }, callback) => {
    try {
      const result = gameService.handlePlayerAction(tableId, playerId, action, amount || 0);

      // Broadcast updated game state to the room
      io.to(`table:${tableId}`).emit(SOCKET_EVENTS.GAME_STATE_CHANGED, result.gameState);

      // Broadcast what action was taken (for UI animations / log)
      io.to(`table:${tableId}`).emit(SOCKET_EVENTS.ACTION_RESULT, {
        playerId,
        action: result.action,
        advancedPhase: result.advancedPhase,
        newPhase: result.gameState.phase,
        pot: result.gameState.pot,
      });

      // If someone won (everyone else folded), notify the room
      if (result.winner) {
        io.to(`table:${tableId}`).emit('hand_winner', {
          winnerId: result.winner.id,
          winnerName: result.winner.name,
          amount: result.winner.amount,
        });
      }

      // If phase advanced and community cards were dealt, send them
      if (result.advancedPhase && result.gameState.communityCards.length > 0) {
        io.to(`table:${tableId}`).emit(SOCKET_EVENTS.COMMUNITY_CARDS, {
          communityCards: result.gameState.communityCards,
          phase: result.gameState.phase,
        });
      }

      if (typeof callback === 'function') {
        callback({ success: true, action: result.action });
      }
    } catch (error) {
      console.error(`❌ Action error: ${error.message}`);
      if (typeof callback === 'function') {
        callback({ success: false, error: error.message });
      }
      socket.emit(SOCKET_EVENTS.ERROR, { message: error.message });
    }
  });

  // ─── Chat ─────────────────────────────────────────────────
  socket.on(SOCKET_EVENTS.CHAT_MESSAGE, ({ tableId, playerId, message }) => {
    io.to(`table:${tableId}`).emit(SOCKET_EVENTS.CHAT_MESSAGE, {
      playerId,
      message,
      timestamp: Date.now(),
    });
  });

  // ─── Cleanup on Disconnect ────────────────────────────────
  socket.on('disconnect', () => {
    gameService.handleDisconnect(socket.id);
  });
}

// ─── Helpers ──────────────────────────────────────────────────

/**
 * Send each player their private hole cards via targeted socket emit.
 * Other players only see `cardCount` in the public state.
 */
function sendHoleCardsToPlayers(io, tableId, gameState) {
  for (const p of gameState.players) {
    if (!p) continue;

    const socketId = gameService.getPlayerSocketId(tableId, p.id);
    if (!socketId) continue;

    const cards = gameService.getPlayerCards(tableId, p.id);
    if (cards.length > 0) {
      io.to(socketId).emit(SOCKET_EVENTS.HOLE_CARDS, {
        playerId: p.id,
        cards,
      });
    }
  }
}

module.exports = { registerSocketHandlers };
