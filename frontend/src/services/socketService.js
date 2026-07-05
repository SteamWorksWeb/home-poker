/**
 * Socket Service — Singleton Connection Manager
 *
 * Ensures only one Socket.io connection exists app-wide.
 * Manages the raw socket instance with configurable reconnection.
 */

import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || '';

/** @type {import('socket.io-client').Socket | null} */
let socket = null;

/**
 * Default socket connection options.
 * - Uses WebSocket transport first for lowest latency
 * - Exponential backoff reconnection (1s → 2s → 4s → 8s → 16s)
 * - Max 5 reconnection attempts before giving up
 */
const DEFAULT_OPTIONS = {
  transports: ['websocket', 'polling'],
  reconnection: true,
  reconnectionAttempts: 5,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 16000,
  timeout: 20000,
  autoConnect: false, // We manage connection lifecycle manually
};

/**
 * Get or create the singleton socket instance.
 * @param {object} [options] - Override default socket options
 * @returns {import('socket.io-client').Socket}
 */
export function getSocket(options = {}) {
  if (!socket) {
    socket = io(SOCKET_URL, {
      ...DEFAULT_OPTIONS,
      ...options,
    });
  }
  return socket;
}

/**
 * Disconnect and destroy the socket instance.
 * Used for full cleanup (e.g., user logout).
 */
export function destroySocket() {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
}

/**
 * Check if a socket connection exists and is connected.
 */
export function isConnected() {
  return socket?.connected ?? false;
}
