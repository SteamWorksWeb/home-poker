/**
 * usePokerSocket — Custom React Hook for Socket.io
 *
 * Manages the full lifecycle of the Socket.io connection:
 * - Establishes connection on mount
 * - Tracks connection state (connected / disconnected / reconnecting)
 * - Provides emit() for sending events
 * - Listens for game state updates and player actions
 * - Full cleanup on unmount to prevent memory leaks
 *
 * @example
 * const { connectionStatus, emit, lastGameState, error } = usePokerSocket();
 *
 * // Join a table
 * emit('join_table', { tableId: 'table-001', playerId: 'p1', buyIn: 5000 }, (response) => {
 *   console.log('Joined:', response);
 * });
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { getSocket, destroySocket } from '../services/socketService';

/**
 * @typedef {'connected' | 'disconnected' | 'reconnecting'} ConnectionStatus
 */

/**
 * @param {object} [options]
 * @param {boolean} [options.autoConnect=true] - Connect immediately on mount
 */
export default function usePokerSocket(options = {}) {
  const { autoConnect = true } = options;

  const [connectionStatus, setConnectionStatus] = useState('disconnected');
  const [lastGameState, setLastGameState] = useState(null);
  const [lastPlayerAction, setLastPlayerAction] = useState(null);
  const [error, setError] = useState(null);
  const [reconnectAttempt, setReconnectAttempt] = useState(0);

  // Track mounted state to prevent state updates after unmount
  const mountedRef = useRef(true);
  const socketRef = useRef(null);

  useEffect(() => {
    mountedRef.current = true;
    const socket = getSocket();
    socketRef.current = socket;

    // ─── Connection Lifecycle Handlers ─────────────────
    const onConnect = () => {
      if (!mountedRef.current) return;
      setConnectionStatus('connected');
      setError(null);
      setReconnectAttempt(0);
      console.log('🟢 Socket connected:', socket.id);
    };

    const onDisconnect = (reason) => {
      if (!mountedRef.current) return;
      setConnectionStatus('disconnected');
      console.log('🔴 Socket disconnected:', reason);
    };

    const onReconnectAttempt = (attempt) => {
      if (!mountedRef.current) return;
      setConnectionStatus('reconnecting');
      setReconnectAttempt(attempt);
      console.log(`🟡 Reconnecting... attempt ${attempt}`);
    };

    const onReconnect = () => {
      if (!mountedRef.current) return;
      setConnectionStatus('connected');
      setReconnectAttempt(0);
      setError(null);
      console.log('🟢 Socket reconnected');
    };

    const onReconnectFailed = () => {
      if (!mountedRef.current) return;
      setConnectionStatus('disconnected');
      setError('Failed to reconnect after maximum attempts.');
      console.log('❌ Reconnection failed');
    };

    const onConnectError = (err) => {
      if (!mountedRef.current) return;
      setError(`Connection error: ${err.message}`);
      console.error('⚠️ Connect error:', err.message);
    };

    // ─── Game Event Handlers ──────────────────────────
    const onGameStateChanged = (state) => {
      if (!mountedRef.current) return;
      setLastGameState(state);
    };

    const onPlayerActed = (action) => {
      if (!mountedRef.current) return;
      setLastPlayerAction(action);
    };

    const onError = (err) => {
      if (!mountedRef.current) return;
      setError(err.message || 'An unknown error occurred');
      console.error('🚨 Socket error:', err);
    };

    // ─── Register All Listeners ───────────────────────
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.io.on('reconnect_attempt', onReconnectAttempt);
    socket.io.on('reconnect', onReconnect);
    socket.io.on('reconnect_failed', onReconnectFailed);
    socket.on('connect_error', onConnectError);
    socket.on('game_state_changed', onGameStateChanged);
    socket.on('player_acted', onPlayerActed);
    socket.on('error', onError);

    // ─── Auto-connect ─────────────────────────────────
    if (autoConnect && !socket.connected) {
      socket.connect();
    }

    // ─── Cleanup ──────────────────────────────────────
    return () => {
      mountedRef.current = false;

      // Remove specific listeners to prevent duplicates
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.io.off('reconnect_attempt', onReconnectAttempt);
      socket.io.off('reconnect', onReconnect);
      socket.io.off('reconnect_failed', onReconnectFailed);
      socket.off('connect_error', onConnectError);
      socket.off('game_state_changed', onGameStateChanged);
      socket.off('player_acted', onPlayerActed);
      socket.off('error', onError);

      console.log('🧹 Socket listeners cleaned up');
    };
  }, [autoConnect]);

  /**
   * Emit an event through the socket.
   * @param {string} event - Event name
   * @param {*} data - Event payload
   * @param {Function} [callback] - Acknowledgement callback
   */
  const emit = useCallback((event, data, callback) => {
    const socket = socketRef.current;
    if (!socket?.connected) {
      console.warn(`⚠️ Cannot emit "${event}" — socket not connected`);
      return false;
    }

    if (typeof callback === 'function') {
      socket.emit(event, data, callback);
    } else {
      socket.emit(event, data);
    }
    return true;
  }, []);

  /**
   * Subscribe to a specific event. Returns an unsubscribe function.
   * Useful for one-off listeners in specific components.
   */
  const subscribe = useCallback((event, handler) => {
    const socket = socketRef.current;
    if (!socket) return () => {};

    socket.on(event, handler);
    return () => socket.off(event, handler);
  }, []);

  /**
   * Force disconnect the socket.
   */
  const disconnect = useCallback(() => {
    const socket = socketRef.current;
    if (socket) {
      socket.disconnect();
    }
  }, []);

  /**
   * Force reconnect the socket.
   */
  const reconnect = useCallback(() => {
    const socket = socketRef.current;
    if (socket && !socket.connected) {
      socket.connect();
    }
  }, []);

  return {
    connectionStatus,
    lastGameState,
    lastPlayerAction,
    error,
    reconnectAttempt,
    emit,
    subscribe,
    disconnect,
    reconnect,
  };
}
