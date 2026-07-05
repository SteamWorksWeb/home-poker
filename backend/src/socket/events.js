/**
 * Socket Event Constants
 * 
 * Re-exports from the shared workspace for backend use.
 * All event names should be referenced from here to maintain
 * a single source of truth across the monorepo.
 */

const { SOCKET_EVENTS, GAME_PHASES } = require('shared');

module.exports = { SOCKET_EVENTS, GAME_PHASES };
