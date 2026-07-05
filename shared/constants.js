/**
 * Shared constants for the Home Poker Platform.
 * Used by both frontend and backend to ensure event name consistency.
 */

// ─── Socket Event Names ────────────────────────────────────────────
const SOCKET_EVENTS = {
  // Connection lifecycle
  CONNECTION: 'connection',
  DISCONNECT: 'disconnect',
  RECONNECT: 'reconnect',

  // Lobby events
  JOIN_LOBBY: 'join_lobby',
  LEAVE_LOBBY: 'leave_lobby',
  LOBBY_UPDATE: 'lobby_update',
  TABLES_LIST: 'tables_list',
  TABLES_UPDATED: 'tables_updated',

  // Table events
  JOIN_TABLE: 'join_table',
  LEAVE_TABLE: 'leave_table',
  TABLE_JOINED: 'table_joined',
  TABLE_LEFT: 'table_left',
  TABLE_UPDATE: 'table_update',

  // Game control events
  START_GAME: 'start_game',
  ADVANCE_PHASE: 'advance_phase',

  // Game action events
  PLACE_BET: 'place_bet',
  FOLD: 'fold',
  CHECK: 'check',
  CALL: 'call',
  RAISE: 'raise',
  ALL_IN: 'all_in',

  // Game state events
  GAME_STATE_CHANGED: 'game_state_changed',
  PLAYER_ACTED: 'player_acted',
  HAND_STARTED: 'hand_started',
  HAND_ENDED: 'hand_ended',
  TURN_CHANGED: 'turn_changed',
  CARDS_DEALT: 'cards_dealt',
  COMMUNITY_CARDS: 'community_cards',
  POT_UPDATED: 'pot_updated',
  SHOWDOWN: 'showdown',
  HOLE_CARDS: 'hole_cards',

  // Player Actions (Betting)
  PLAYER_ACTION: 'player_action',
  ACTION_RESULT: 'action_result',

  // Chat
  CHAT_MESSAGE: 'chat_message',

  // Errors
  ERROR: 'error',
};

// ─── Game Types ────────────────────────────────────────────────────
const GAME_TYPES = {
  TEXAS_HOLDEM: 'texas_holdem',
  OMAHA: 'omaha',
  OMAHA_HI_LO: 'omaha_hi_lo',
  SHORT_DECK: 'short_deck',
};

// ─── Table Features / Tags ─────────────────────────────────────────
const TABLE_FEATURES = {
  RE_ENTRY: 're_entry',
  BOUNTY: 'bounty',
  CAP_LIMIT: 'cap_limit',
  TURBO: 'turbo',
  DEEP_STACK: 'deep_stack',
  ANTE: 'ante',
};

// ─── User Roles ────────────────────────────────────────────────────
const USER_ROLES = {
  PLAYER: 'PLAYER',
  ADMIN: 'ADMIN',
};

// ─── Transaction Types ─────────────────────────────────────────────
const TRANSACTION_TYPES = {
  ADD: 'ADD',
  REMOVE: 'REMOVE',
};

// ─── Game Phases ───────────────────────────────────────────────────
const GAME_PHASES = {
  WAITING: 'waiting',
  PRE_FLOP: 'pre_flop',
  FLOP: 'flop',
  TURN: 'turn',
  RIVER: 'river',
  SHOWDOWN: 'showdown',
};

module.exports = {
  SOCKET_EVENTS,
  GAME_TYPES,
  TABLE_FEATURES,
  USER_ROLES,
  TRANSACTION_TYPES,
  GAME_PHASES,
};
