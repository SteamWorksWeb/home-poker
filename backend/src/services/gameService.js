/**
 * Game Service — Texas Hold'em Engine
 *
 * Full game state management for Texas Hold'em tables:
 * - Standard 52-card deck with Fisher-Yates cryptographic shuffle
 * - Game phase progression: Waiting → Pre-flop → Flop → Turn → River → Showdown
 * - Hole card dealing and community card dealing
 * - Blind posting and basic betting round management
 * - In-memory table state with socket mapping
 */

const { GAME_PHASES } = require('shared');
const crypto = require('crypto');

// ─── Card Constants ───────────────────────────────────────────
const SUITS = ['hearts', 'diamonds', 'clubs', 'spades'];
const VALUES = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

/**
 * Generate a standard 52-card deck.
 * Each card is { suit, value, code } where code is e.g. "Ah", "Td", "2c".
 */
function createDeck() {
  const deck = [];
  const suitCodes = { hearts: 'h', diamonds: 'd', clubs: 'c', spades: 's' };
  for (const suit of SUITS) {
    for (const value of VALUES) {
      deck.push({
        suit,
        value,
        code: `${value === '10' ? 'T' : value}${suitCodes[suit]}`,
      });
    }
  }
  return deck;
}

/**
 * Fisher-Yates shuffle using crypto.randomInt for uniform distribution.
 * This avoids Math.random() bias and provides better randomness.
 * @param {Array} deck
 * @returns {Array} Shuffled deck (mutates in place and returns)
 */
function shuffleDeck(deck) {
  for (let i = deck.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// ─── In-Memory State ───────────────────────────────────────────
/** @type {Map<string, object>} */
const activeTables = new Map();

/** @type {Map<string, { tableId: string, playerId: string }>} */
const socketToPlayer = new Map();

// ─── Initialize Default Tables (Mock Data for Lobby) ───────────
function initializeDefaultTables() {
  const defaultTables = [
    {
      id: 'table-001',
      name: 'The Velvet Room',
      gameType: 'texas_holdem',
      stakes: { smallBlind: 25, bigBlind: 50 },
      maxPlayers: 9,
      players: [],
      features: ['deep_stack'],
      phase: GAME_PHASES.WAITING,
      pot: 0,
      communityCards: [],
      deck: [],
      dealerIndex: -1,
      currentPlayerIndex: -1,
      currentBet: 0,
      minBuyIn: 2500,
      maxBuyIn: 10000,
      handNumber: 0,
    },
    {
      id: 'table-002',
      name: 'High Roller Suite',
      gameType: 'texas_holdem',
      stakes: { smallBlind: 100, bigBlind: 200 },
      maxPlayers: 6,
      players: [],
      features: ['bounty', 'ante'],
      phase: GAME_PHASES.WAITING,
      pot: 0,
      communityCards: [],
      deck: [],
      dealerIndex: -1,
      currentPlayerIndex: -1,
      currentBet: 0,
      minBuyIn: 10000,
      maxBuyIn: 50000,
      handNumber: 0,
    },
    {
      id: 'table-003',
      name: "Beginner's Luck",
      gameType: 'texas_holdem',
      stakes: { smallBlind: 5, bigBlind: 10 },
      maxPlayers: 9,
      players: [],
      features: ['re_entry'],
      phase: GAME_PHASES.WAITING,
      pot: 0,
      communityCards: [],
      deck: [],
      dealerIndex: -1,
      currentPlayerIndex: -1,
      currentBet: 0,
      minBuyIn: 500,
      maxBuyIn: 2000,
      handNumber: 0,
    },
  ];

  defaultTables.forEach((table) => {
    activeTables.set(table.id, table);
  });
}

// ─── Dynamic Table Management ──────────────────────────────────

/**
 * Counter for generating unique table IDs.
 */
let tableIdCounter = 3; // Start after the 3 default tables

/**
 * Calculate buy-in range based on big blind.
 * Standard: 50x to 200x the big blind.
 */
function calculateBuyInRange(bigBlind) {
  return {
    minBuyIn: bigBlind * 50,
    maxBuyIn: bigBlind * 200,
  };
}

/**
 * Determine table features based on game configuration.
 */
function determineFeatures(stakes, gameType) {
  const features = [];
  if (stakes.bigBlind >= 200) features.push('deep_stack');
  if (stakes.bigBlind >= 100) features.push('bounty');
  if (gameType === 'Limit') features.push('cap_limit');
  return features;
}

/**
 * Create a new poker table dynamically.
 * Called by the admin POST /api/admin/tables endpoint.
 *
 * @param {object} config
 * @param {string} config.name - Table display name
 * @param {string} config.gameType - 'texas_holdem' (default)
 * @param {string} config.limitType - 'NoLimit' (default) or 'Limit'
 * @param {number} config.smallBlind - Small blind amount
 * @param {number} config.bigBlind - Big blind amount
 * @param {number} config.maxPlayers - Max players (2-10, default 9)
 * @returns {object} The created table (public summary)
 */
function createTable({ name, gameType = 'texas_holdem', limitType = 'NoLimit', smallBlind, bigBlind, maxPlayers = 9 }) {
  // ─── Validation ──────────────────────────────────
  if (!name || !name.trim()) throw new Error('Table name is required');
  if (!smallBlind || !bigBlind) throw new Error('Small blind and big blind are required');
  if (smallBlind <= 0 || bigBlind <= 0) throw new Error('Blinds must be positive integers');
  if (bigBlind < smallBlind * 2) throw new Error('Big blind must be at least 2x the small blind');
  if (maxPlayers < 2 || maxPlayers > 10) throw new Error('Max players must be between 2 and 10');

  const blinds = { smallBlind, bigBlind };
  const buyInRange = calculateBuyInRange(bigBlind);

  tableIdCounter++;
  const id = `table-${String(tableIdCounter).padStart(3, '0')}`;

  const table = {
    id,
    name: name.trim(),
    gameType,
    limitType,
    stakes: blinds,
    maxPlayers,
    players: [],
    features: determineFeatures(blinds, limitType),
    phase: GAME_PHASES.WAITING,
    pot: 0,
    communityCards: [],
    deck: [],
    dealerIndex: -1,
    currentPlayerIndex: -1,
    currentBet: 0,
    minBuyIn: buyInRange.minBuyIn,
    maxBuyIn: buyInRange.maxBuyIn,
    handNumber: 0,
    createdAt: Date.now(),
  };

  activeTables.set(id, table);
  console.log(`🆕 Table created: "${table.name}" (${id}) — ${smallBlind}/${bigBlind} ${limitType}`);
  return getTablePublicSummary(id);
}

/**
 * Delete (close) a table.
 * Removes all players from the table first.
 * Called by the admin DELETE /api/admin/tables/:id endpoint.
 *
 * @param {string} tableId
 * @returns {boolean} True if the table was deleted
 */
function deleteTable(tableId) {
  const table = activeTables.get(tableId);
  if (!table) throw new Error(`Table ${tableId} not found`);

  // Clean up all player socket mappings for this table
  table.players.forEach((p) => {
    if (p) {
      socketToPlayer.delete(p.socketId);
    }
  });

  activeTables.delete(tableId);
  console.log(`🗑️ Table deleted: "${table.name}" (${tableId})`);
  return true;
}

initializeDefaultTables();

// ─── Core Game Engine ──────────────────────────────────────────

/**
 * Start a new hand at the table.
 * Shuffles deck, moves dealer button, posts blinds, deals hole cards.
 * Requires at least 2 active players.
 *
 * @param {string} tableId
 * @returns {object} The full public game state
 */
function startHand(tableId) {
  const table = activeTables.get(tableId);
  if (!table) throw new Error(`Table ${tableId} not found`);

  const activePlayers = table.players.filter((p) => p !== null);
  if (activePlayers.length < 2) {
    throw new Error('Need at least 2 players to start a hand');
  }

  // ─── Reset for new hand ───────────────────────────
  table.handNumber++;
  table.pot = 0;
  table.communityCards = [];
  table.currentBet = 0;

  // Reset all player hand-state — bring in sittingOut players
  activePlayers.forEach((p) => {
    p.cards = [];
    p.isFolded = false;
    p.isAllIn = false;
    p.currentBet = 0;
    p.hasActed = false;
    p.sittingOut = false; // All seated players participate in this hand
    p.lastAction = null;
  });

  // ─── Shuffle a fresh deck ─────────────────────────
  table.deck = shuffleDeck(createDeck());

  // ─── Move dealer button ───────────────────────────
  // Find the next active player after the current dealer
  table.dealerIndex = findNextActivePlayerIndex(table, table.dealerIndex);
  const sbIndex = findNextActivePlayerIndex(table, table.dealerIndex);
  const bbIndex = findNextActivePlayerIndex(table, sbIndex);

  // ─── Post blinds ──────────────────────────────────
  const sbPlayer = table.players[sbIndex];
  const bbPlayer = table.players[bbIndex];

  const sbAmount = Math.min(table.stakes.smallBlind, sbPlayer.chips);
  sbPlayer.chips -= sbAmount;
  sbPlayer.currentBet = sbAmount;
  table.pot += sbAmount;

  const bbAmount = Math.min(table.stakes.bigBlind, bbPlayer.chips);
  bbPlayer.chips -= bbAmount;
  bbPlayer.currentBet = bbAmount;
  table.pot += bbAmount;

  table.currentBet = table.stakes.bigBlind;

  // ─── Deal 2 hole cards to each active player ──────
  // Deal one card at a time in order (standard dealing procedure)
  for (let round = 0; round < 2; round++) {
    for (let i = 0; i < table.maxPlayers; i++) {
      const dealIndex = (table.dealerIndex + 1 + i) % table.maxPlayers;
      const player = table.players[dealIndex];
      if (player) {
        player.cards.push(table.deck.pop());
      }
    }
  }

  // ─── Set phase and active player ──────────────────
  table.phase = GAME_PHASES.PRE_FLOP;
  // Action starts with the player after the big blind
  table.currentPlayerIndex = findNextActivePlayerIndex(table, bbIndex);

  console.log(`🃏 Hand #${table.handNumber} started at "${table.name}" — ${activePlayers.length} players`);

  return getTableState(tableId);
}

/**
 * Deal community cards based on the current phase.
 * Pre-flop → Flop (3 cards), Flop → Turn (1 card), Turn → River (1 card)
 *
 * @param {string} tableId
 * @returns {object} Updated game state
 */
function advancePhase(tableId) {
  const table = activeTables.get(tableId);
  if (!table) throw new Error(`Table ${tableId} not found`);

  // Reset current bets for the new round
  table.players.forEach((p) => {
    if (p) p.currentBet = 0;
  });
  table.currentBet = 0;

  // Burn and deal based on current phase
  switch (table.phase) {
    case GAME_PHASES.PRE_FLOP: {
      // Burn one, deal three (the flop)
      table.deck.pop(); // burn
      table.communityCards.push(table.deck.pop());
      table.communityCards.push(table.deck.pop());
      table.communityCards.push(table.deck.pop());
      table.phase = GAME_PHASES.FLOP;
      console.log(`🃏 Flop dealt at "${table.name}":`, table.communityCards.map((c) => c.code).join(' '));
      break;
    }
    case GAME_PHASES.FLOP: {
      // Burn one, deal one (the turn)
      table.deck.pop(); // burn
      table.communityCards.push(table.deck.pop());
      table.phase = GAME_PHASES.TURN;
      console.log(`🃏 Turn dealt at "${table.name}":`, table.communityCards[3].code);
      break;
    }
    case GAME_PHASES.TURN: {
      // Burn one, deal one (the river)
      table.deck.pop(); // burn
      table.communityCards.push(table.deck.pop());
      table.phase = GAME_PHASES.RIVER;
      console.log(`🃏 River dealt at "${table.name}":`, table.communityCards[4].code);
      break;
    }
    case GAME_PHASES.RIVER: {
      // Move to showdown
      table.phase = GAME_PHASES.SHOWDOWN;
      console.log(`🎭 Showdown at "${table.name}"`);
      break;
    }
    default:
      throw new Error(`Cannot advance from phase: ${table.phase}`);
  }

  // Action starts with the first active player after the dealer
  table.currentPlayerIndex = findNextActivePlayerIndex(table, table.dealerIndex);

  return getTableState(tableId);
}

/**
 * Find the next active (non-null, non-folded, non-all-in) player index.
 * Used for determining who acts next in a betting round.
 * Wraps around the table circularly.
 */
function findNextActivePlayerIndex(table, fromIndex) {
  for (let i = 1; i <= table.maxPlayers; i++) {
    const idx = (fromIndex + i) % table.maxPlayers;
    const player = table.players[idx];
    if (player && !player.isFolded && !player.isAllIn && !player.sittingOut) {
      return idx;
    }
  }
  return -1; // No active players found
}

/**
 * Find the next non-folded player (including all-in players).
 * Used for dealer button advancement and dealing.
 */
function findNextNonFoldedIndex(table, fromIndex) {
  for (let i = 1; i <= table.maxPlayers; i++) {
    const idx = (fromIndex + i) % table.maxPlayers;
    const player = table.players[idx];
    if (player && !player.isFolded && !player.sittingOut) {
      return idx;
    }
  }
  return -1;
}

/**
 * Count players still in the hand (not folded, not sitting out).
 */
function countActivePlayers(table) {
  return table.players.filter((p) => p && !p.isFolded && !p.sittingOut).length;
}

/**
 * Check if the current betting round is complete.
 * A round is complete when all non-folded, non-all-in players have:
 * 1. Acted at least once (hasActed === true)
 * 2. Put in the same amount as the current bet (or are all-in)
 */
function isBettingRoundComplete(table) {
  const activePlayers = table.players.filter(
    (p) => p && !p.isFolded && !p.isAllIn && !p.sittingOut
  );

  // If no active players can act (everyone folded or all-in), round is complete
  if (activePlayers.length === 0) return true;

  // All remaining players must have acted AND matched the current bet
  return activePlayers.every(
    (p) => p.hasActed && p.currentBet === table.currentBet
  );
}

// ─── Table Management ──────────────────────────────────────────

function getActiveTables() {
  return Array.from(activeTables.values()).map((table) => ({
    id: table.id,
    name: table.name,
    gameType: table.gameType,
    stakes: table.stakes,
    playerCount: table.players.filter((p) => p !== null).length,
    maxPlayers: table.maxPlayers,
    features: table.features,
    phase: table.phase,
    minBuyIn: table.minBuyIn,
    maxBuyIn: table.maxBuyIn,
  }));
}

function joinTable(tableId, playerId, socketId, buyIn, options = {}) {
  const { seatIndex = -1, playerName = playerId } = options;
  const table = activeTables.get(tableId);
  if (!table) throw new Error(`Table ${tableId} not found`);

  const activePlayers = table.players.filter((p) => p !== null);
  if (activePlayers.length >= table.maxPlayers) throw new Error('Table is full');
  if (activePlayers.find((p) => p.id === playerId)) throw new Error('Already at this table');
  if (buyIn < table.minBuyIn || buyIn > table.maxBuyIn) {
    throw new Error(`Buy-in must be between ${table.minBuyIn} and ${table.maxBuyIn}`);
  }

  // Ensure the players array is large enough (sparse)
  while (table.players.length < table.maxPlayers) {
    table.players.push(null);
  }

  // ─── Seat selection ─────────────────────────────────
  let seat = -1;
  if (seatIndex >= 0 && seatIndex < table.maxPlayers) {
    // Player requested a specific seat
    if (table.players[seatIndex] !== null) {
      throw new Error(`Seat ${seatIndex + 1} is already occupied`);
    }
    seat = seatIndex;
  } else {
    // Find first open seat
    for (let i = 0; i < table.maxPlayers; i++) {
      if (!table.players[i]) {
        seat = i;
        break;
      }
    }
  }

  if (seat === -1) throw new Error('No open seats available');

  // ─── Determine if player joins mid-hand ─────────────
  const isHandActive = table.phase !== GAME_PHASES.WAITING;

  const player = {
    id: playerId,
    socketId,
    seat,
    name: playerName,
    chips: buyIn,
    cards: [],
    isFolded: false,
    isAllIn: false,
    currentBet: 0,
    sittingOut: isHandActive, // Wait for next hand if joining mid-hand
  };

  table.players[seat] = player;
  socketToPlayer.set(socketId, { tableId, playerId });

  if (isHandActive) {
    console.log(`🪑 ${playerName} sat at seat ${seat + 1} (sitting out until next hand)`);
  }

  return { seat, tableState: getTableState(tableId) };
}

function leaveTable(tableId, playerId) {
  const table = activeTables.get(tableId);
  if (!table) return;

  const seatIndex = table.players.findIndex((p) => p && p.id === playerId);
  if (seatIndex !== -1) {
    const player = table.players[seatIndex];
    socketToPlayer.delete(player.socketId);
    table.players[seatIndex] = null; // Keep the seat slot, mark as empty
  }
}

/**
 * Handle a player action during a betting round.
 * Validates it's the player's turn, processes the action,
 * and determines if the betting round is complete.
 *
 * @param {string} tableId
 * @param {string} playerId
 * @param {string} action - 'fold' | 'check' | 'call' | 'raise'
 * @param {number} [amount=0] - Raise total (how much the player's currentBet becomes)
 * @returns {{ gameState, action, advancedPhase, winner }}
 */
function handlePlayerAction(tableId, playerId, action, amount = 0) {
  const table = activeTables.get(tableId);
  if (!table) throw new Error(`Table ${tableId} not found`);

  // ─── Validate it's this player's turn ──────────────
  const player = table.players.find((p) => p && p.id === playerId);
  if (!player) throw new Error('Player not at this table');
  if (player.isFolded) throw new Error('You have already folded');
  if (player.isAllIn) throw new Error('You are all-in');
  if (table.currentPlayerIndex !== player.seat) {
    throw new Error('Not your turn');
  }

  let actionResult = { action, amount: 0 };

  switch (action) {
    // ─── FOLD ─────────────────────────────────────
    case 'fold':
      player.isFolded = true;
      player.hasActed = true;
      player.lastAction = 'fold';
      actionResult.amount = 0;

      // Check if only one player remains → they win
      if (countActivePlayers(table) === 1) {
        const winner = table.players.find((p) => p && !p.isFolded && !p.sittingOut);
        winner.chips += table.pot;
        const winAmount = table.pot;
        table.pot = 0;
        table.phase = GAME_PHASES.WAITING;
        table.currentPlayerIndex = -1;

        console.log(`🏆 ${winner.name} wins ${winAmount} (all others folded)`);

        return {
          gameState: getTableState(tableId),
          action: 'fold',
          advancedPhase: false,
          winner: { id: winner.id, name: winner.name, amount: winAmount },
        };
      }
      break;

    // ─── CHECK ────────────────────────────────────
    case 'check':
      if (table.currentBet > player.currentBet) {
        throw new Error(`Cannot check — current bet is ${table.currentBet}, you have ${player.currentBet}. You must call ${table.currentBet - player.currentBet} or fold.`);
      }
      player.hasActed = true;
      player.lastAction = 'check';
      actionResult.amount = 0;
      break;

    // ─── CALL ─────────────────────────────────────
    case 'call': {
      const callAmount = Math.min(table.currentBet - player.currentBet, player.chips);
      if (callAmount <= 0) {
        throw new Error('Nothing to call — use check instead');
      }
      player.chips -= callAmount;
      player.currentBet += callAmount;
      table.pot += callAmount;
      if (player.chips === 0) player.isAllIn = true;
      player.hasActed = true;
      player.lastAction = 'call';
      actionResult.amount = callAmount;
      break;
    }

    // ─── RAISE ────────────────────────────────────
    case 'raise': {
      // Amount is the TOTAL raise-to amount, not the increment
      const raiseTotal = amount;
      const additional = raiseTotal - player.currentBet;

      if (additional <= 0) {
        throw new Error('Raise must be higher than your current bet');
      }
      if (additional > player.chips) {
        throw new Error(`Insufficient chips. You have ${player.chips}, need ${additional}`);
      }
      if (raiseTotal < table.currentBet * 2 && raiseTotal < player.chips + player.currentBet) {
        // Min raise is 2x current bet (unless going all-in)
        throw new Error(`Minimum raise is ${table.currentBet * 2}. You tried ${raiseTotal}.`);
      }

      player.chips -= additional;
      player.currentBet = raiseTotal;
      table.pot += additional;
      table.currentBet = raiseTotal;
      if (player.chips === 0) player.isAllIn = true;

      // A raise re-opens action — reset hasActed for everyone else
      table.players.forEach((p) => {
        if (p && !p.isFolded && !p.isAllIn && !p.sittingOut && p.id !== playerId) {
          p.hasActed = false;
        }
      });

      player.hasActed = true;
      player.lastAction = 'raise';
      actionResult.amount = additional;
      break;
    }

    default:
      throw new Error(`Unknown action: ${action}`);
  }

  // ─── Advance Turn ──────────────────────────────────
  table.currentPlayerIndex = findNextActivePlayerIndex(table, player.seat);

  // ─── Check if Betting Round is Complete ────────────
  let advancedPhase = false;
  if (isBettingRoundComplete(table)) {
    advancedPhase = true;
    advanceBettingRound(table);
  }

  console.log(`🎯 ${player.name}: ${action}${actionResult.amount > 0 ? ` ${actionResult.amount}` : ''} | Pot: ${table.pot} | Phase: ${table.phase}`);

  return {
    gameState: getTableState(tableId),
    action,
    advancedPhase,
    winner: null,
  };
}

/**
 * Advance to the next betting round (deal community cards).
 * Called automatically when a betting round completes.
 */
function advanceBettingRound(table) {
  // Reset per-round state
  table.players.forEach((p) => {
    if (p && !p.sittingOut) {
      p.currentBet = 0;
      p.hasActed = false;
      p.lastAction = null;
    }
  });
  table.currentBet = 0;

  switch (table.phase) {
    case GAME_PHASES.PRE_FLOP:
      table.deck.pop(); // burn
      table.communityCards.push(table.deck.pop(), table.deck.pop(), table.deck.pop());
      table.phase = GAME_PHASES.FLOP;
      console.log(`🃏 Flop:`, table.communityCards.map((c) => c.code).join(' '));
      break;
    case GAME_PHASES.FLOP:
      table.deck.pop();
      table.communityCards.push(table.deck.pop());
      table.phase = GAME_PHASES.TURN;
      console.log(`🃏 Turn:`, table.communityCards[3].code);
      break;
    case GAME_PHASES.TURN:
      table.deck.pop();
      table.communityCards.push(table.deck.pop());
      table.phase = GAME_PHASES.RIVER;
      console.log(`🃏 River:`, table.communityCards[4].code);
      break;
    case GAME_PHASES.RIVER:
      table.phase = GAME_PHASES.SHOWDOWN;
      console.log(`🎭 Showdown`);
      break;
  }

  // Post-flop action starts with first active player after dealer
  table.currentPlayerIndex = findNextActivePlayerIndex(table, table.dealerIndex);

  // If no one can act (all all-in), keep advancing
  if (table.currentPlayerIndex === -1 && table.phase !== GAME_PHASES.SHOWDOWN) {
    advanceBettingRound(table);
  }
}

function handleDisconnect(socketId) {
  const mapping = socketToPlayer.get(socketId);
  if (mapping) {
    leaveTable(mapping.tableId, mapping.playerId);
    console.log(`🧹 Cleaned up ${mapping.playerId} from table ${mapping.tableId}`);
  }
}

/**
 * Build the public game state for broadcast.
 * IMPORTANT: Player hole cards are NOT included here.
 * Each player's cards must be sent via targeted emit.
 */
function getTableState(tableId) {
  const table = activeTables.get(tableId);
  if (!table) return null;

  return {
    id: table.id,
    name: table.name,
    gameType: table.gameType,
    stakes: table.stakes,
    phase: table.phase,
    pot: table.pot,
    communityCards: table.communityCards.map((c) => ({ suit: c.suit, value: c.value, code: c.code })),
    dealerIndex: table.dealerIndex,
    currentPlayerIndex: table.currentPlayerIndex,
    currentBet: table.currentBet,
    handNumber: table.handNumber,
    minBuyIn: table.minBuyIn,
    maxBuyIn: table.maxBuyIn,
    players: table.players.map((p) => {
      if (!p) return null;
      return {
        id: p.id,
        seat: p.seat,
        name: p.name,
        chips: p.chips,
        isFolded: p.isFolded,
        isAllIn: p.isAllIn,
        sittingOut: p.sittingOut || false,
        currentBet: p.currentBet,
        cardCount: p.cards.length,
        lastAction: p.lastAction || null,
      };
    }),
  };
}

/**
 * Get a specific player's private data (their hole cards).
 * This should only be sent to the specific player's socket.
 */
function getPlayerCards(tableId, playerId) {
  const table = activeTables.get(tableId);
  if (!table) return [];

  const player = table.players.find((p) => p && p.id === playerId);
  if (!player) return [];

  return player.cards.map((c) => ({ suit: c.suit, value: c.value, code: c.code }));
}

/**
 * Get the socket ID for a player at a given table.
 * Used by the socket handler to send private hole cards.
 */
function getPlayerSocketId(tableId, playerId) {
  const table = activeTables.get(tableId);
  if (!table) return null;
  const player = table.players.find((p) => p && p.id === playerId);
  return player ? player.socketId : null;
}

/**
 * Get a single table's public summary (same format as getActiveTables).
 * Used by admin routes and socket handlers.
 */
function getTablePublicSummary(tableId) {
  const table = activeTables.get(tableId);
  if (!table) return null;

  return {
    id: table.id,
    name: table.name,
    gameType: table.gameType,
    limitType: table.limitType,
    stakes: table.stakes,
    playerCount: table.players.filter((p) => p !== null).length,
    maxPlayers: table.maxPlayers,
    features: table.features,
    phase: table.phase,
    minBuyIn: table.minBuyIn,
    maxBuyIn: table.maxBuyIn,
    createdAt: table.createdAt,
  };
}

module.exports = {
  getActiveTables,
  getTablePublicSummary,
  createTable,
  deleteTable,
  joinTable,
  leaveTable,
  handlePlayerAction,
  handleDisconnect,
  getTableState,
  startHand,
  advancePhase,
  getPlayerCards,
  getPlayerSocketId,
  // Exported for testing
  createDeck,
  shuffleDeck,
};
