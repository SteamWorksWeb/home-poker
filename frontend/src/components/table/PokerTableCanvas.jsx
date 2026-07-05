/**
 * PokerTableCanvas — HTML5 Canvas Poker Table Component
 *
 * Renders the poker table with a requestAnimationFrame loop.
 * Integrates Socket.io for live state and ActionControls for betting.
 *
 * Mobile features:
 * - Orientation detection: prompts user to rotate to landscape
 * - Responsive canvas that fills available space on any screen size
 * - HiDPI/Retina scaling via initCanvasHiDPI
 * - Safe-area-aware layout
 *
 * Draw order:
 * 1. Background → Table → Community Cards → Pot
 * 2. Seats → Player Bets → Active Indicator → Last Actions
 * 3. Hole Cards
 *
 * The draw function reads from refs (not React state) so it never
 * needs to be re-created when game state updates.
 */

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ArrowLeft, Maximize2, Minimize2, Volume2, VolumeX, Play, LogIn, Smartphone } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { initCanvasHiDPI, startRenderLoop } from '../../utils/canvas/renderer';
import {
  drawTable,
  drawSeats,
  drawPot,
  drawCommunityArea,
  drawHoleCards,
  drawPlayerBets,
  drawActiveIndicator,
  drawLastActions,
  SEAT_POSITIONS,
} from '../../utils/canvas/tableGraphics';
import usePokerSocket from '../../hooks/usePokerSocket';
import { useAuth } from '../../contexts/AuthContext';
import BuyInModal from './BuyInModal';
import LoginModal from '../auth/LoginModal';
import ActionControls from './ActionControls';

export default function PokerTableCanvas() {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const navigate = useNavigate();
  const { tableId } = useParams();
  const { user, isAuthenticated } = useAuth();

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  // ─── Orientation Detection ──────────────────────────────
  const [isPortrait, setIsPortrait] = useState(
    window.innerHeight > window.innerWidth
  );

  useEffect(() => {
    const handleResize = () => {
      setIsPortrait(window.innerHeight > window.innerWidth);
    };
    window.addEventListener('resize', handleResize);
    // Also listen for orientation change explicitly
    window.addEventListener('orientationchange', () => {
      // Slight delay for the layout to settle
      setTimeout(handleResize, 300);
    });
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  // ─── Socket Integration ──────────────────────────────
  const { connectionStatus, lastGameState, emit, subscribe } = usePokerSocket();

  // Local state
  const [gameState, setGameState] = useState(null);
  // tableMetadata holds REST-fetched minBuyIn/maxBuyIn before any socket state arrives
  const [tableMetadata, setTableMetadata] = useState(null);
  const [myCards, setMyCards] = useState([]);
  const [myPlayerId, setMyPlayerId] = useState(null);
  const [statusMessage, setStatusMessage] = useState('Connecting...');
  const [mySeat, setMySeat] = useState(-1);
  const [winnerMessage, setWinnerMessage] = useState(null);
  const [seatError, setSeatError] = useState(null); // Visible error toast for join failures

  // Modal state
  const [buyInModal, setBuyInModal] = useState({ open: false, seatIndex: -1 });
  const [loginModalOpen, setLoginModalOpen] = useState(false);

  // Refs for RAF draw loop
  const gameStateRef = useRef(null);
  const myCardsRef = useRef([]);
  const myPlayerIdRef = useRef(null);
  // Ref for canvas click handler so it always calls the latest handleSeatClick
  // (avoids stale closure when mySeat changes)
  const handleSeatClickRef = useRef(null);

  useEffect(() => { gameStateRef.current = gameState; }, [gameState]);
  useEffect(() => { myCardsRef.current = myCards; }, [myCards]);
  useEffect(() => { myPlayerIdRef.current = myPlayerId; }, [myPlayerId]);

  // ─── Fetch table metadata from REST on mount ──────────
  // This ensures minBuyIn/maxBuyIn are available for BuyInModal
  // even before the first GAME_STATE_CHANGED socket event.
  useEffect(() => {
    if (!tableId) return;
    fetch(`/api/tables`)
      .then((r) => r.json())
      .then((data) => {
        if (data.success) {
          const t = data.data.find((t) => t.id === tableId);
          if (t) setTableMetadata(t);
        }
      })
      .catch((err) => console.warn('Could not pre-fetch table metadata:', err));
  }, [tableId]);

  // ─── Listen for game state updates ────────────────────
  useEffect(() => {
    if (!lastGameState) return;
    setGameState(lastGameState);

    const phaseMessages = {
      waiting: 'Waiting for players...',
      pre_flop: `Hand #${lastGameState.handNumber} — Pre-Flop`,
      flop: `Hand #${lastGameState.handNumber} — Flop`,
      turn: `Hand #${lastGameState.handNumber} — Turn`,
      river: `Hand #${lastGameState.handNumber} — River`,
      showdown: `Hand #${lastGameState.handNumber} — Showdown`,
    };
    setStatusMessage(phaseMessages[lastGameState.phase] || lastGameState.phase);
  }, [lastGameState]);

  // ─── Listen for private hole cards ────────────────────
  useEffect(() => {
    const unsub = subscribe('hole_cards', (data) => {
      if (data?.cards) {
        setMyCards(data.cards);
        setMyPlayerId(data.playerId);
      }
    });
    return unsub;
  }, [subscribe]);

  // ─── Listen for hand winner ───────────────────────────
  useEffect(() => {
    const unsub = subscribe('hand_winner', (data) => {
      if (data) {
        setWinnerMessage(`${data.winnerName} wins ${data.amount} chips!`);
        // Clear cards after a win
        setMyCards([]);
        // Auto-dismiss after 4 seconds
        setTimeout(() => setWinnerMessage(null), 4000);
      }
    });
    return unsub;
  }, [subscribe]);

  // ─── Connection status ────────────────────────────────
  useEffect(() => {
    if (connectionStatus === 'connected' && !gameState) {
      setStatusMessage('Connected — click an open seat to join');
    } else if (connectionStatus === 'disconnected') {
      setStatusMessage('Disconnected');
    } else if (connectionStatus === 'reconnecting') {
      setStatusMessage('Reconnecting...');
    }
  }, [connectionStatus, gameState]);

  // ─── Canvas Render Loop ───────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    let renderLoop = null;

    const resizeCanvas = () => {
      const parentWidth = container.clientWidth;
      const parentHeight = container.clientHeight;

      // Use full available space (no fixed aspect ratio — fill the container)
      // For landscape: favor wider aspect; for portrait: still fill but maintain playability
      const width = parentWidth;
      const height = parentHeight;

      initCanvasHiDPI(canvas, width, height);
      if (renderLoop) renderLoop.stop();
      renderLoop = startRenderLoop(canvas, draw);
    };

    const draw = (ctx, width, height, deltaTime) => {
      // Timestamp for animations
      const now = performance.now();

      // Background
      ctx.fillStyle = '#0a0e1a';
      ctx.fillRect(0, 0, width, height);

      // Table felt
      drawTable(ctx, width, height);

      const gs = gameStateRef.current;

      if (gs) {
        // Community cards + pot
        drawCommunityArea(ctx, width, height, gs.communityCards || []);
        drawPot(ctx, width, height, gs.pot || 0);

        // Seats
        drawSeats(ctx, width, height, gs.players || [], {
          dealerIndex: gs.dealerIndex,
          currentPlayerIndex: gs.currentPlayerIndex,
          phase: gs.phase,
        });

        // Player bets (chip amounts in front of seats)
        drawPlayerBets(ctx, width, height, gs.players || []);

        // Active player indicator (pulsing ring + timer arc)
        if (gs.phase !== 'waiting' && gs.phase !== 'showdown') {
          drawActiveIndicator(ctx, width, height, gs.currentPlayerIndex, now);
        }

        // Last action labels
        drawLastActions(ctx, width, height, gs.players || []);

        // Hole cards
        drawHoleCards(
          ctx, width, height,
          gs.players || [],
          myCardsRef.current,
          myPlayerIdRef.current,
        );
      } else {
        drawCommunityArea(ctx, width, height, []);
        drawSeats(ctx, width, height, [], {});
      }
    };

    const resizeObserver = new ResizeObserver(resizeCanvas);
    resizeObserver.observe(container);
    resizeCanvas();

    return () => {
      if (renderLoop) renderLoop.stop();
      resizeObserver.disconnect();
    };
  }, []);

  // ─── Canvas Click Detection ───────────────────────────
  // NOTE: We register the listener only once (empty dep array) and call
  // handleSeatClickRef.current() to avoid stale-closure bugs when mySeat
  // or isAuthenticated changes between renders.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleCanvasClick = (e) => {
      const rect = canvas.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const clickY = e.clientY - rect.top;
      const canvasW = canvas.clientWidth;
      const canvasH = canvas.clientHeight;

      const seatRadius = Math.min(canvasW, canvasH) * 0.055;
      const hitRadius = seatRadius * 1.3;

      for (let i = 0; i < SEAT_POSITIONS.length; i++) {
        const pos = SEAT_POSITIONS[i];
        const seatPixelX = pos.x * canvasW;
        const seatPixelY = pos.y * canvasH;

        const dx = clickX - seatPixelX;
        const dy = clickY - seatPixelY;
        if (Math.sqrt(dx * dx + dy * dy) <= hitRadius) {
          const gs = gameStateRef.current;
          // Seat is open if: no gameState yet (waiting room) OR slot is null
          const seatOccupied = gs?.players?.[i] != null;
          if (!seatOccupied) {
            // Call via ref so we always get the latest version of the handler
            handleSeatClickRef.current?.(i);
          }
          return;
        }
      }
    };

    canvas.addEventListener('click', handleCanvasClick);
    canvas.style.cursor = 'pointer';
    return () => canvas.removeEventListener('click', handleCanvasClick);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps — intentionally runs once

  // ─── Handle Seat Click ────────────────────────────────
  const handleSeatClick = useCallback((seatIndex) => {
    if (!isAuthenticated) {
      setLoginModalOpen(true);
      return;
    }
    if (mySeat >= 0) {
      setStatusMessage('You are already seated at this table');
      return;
    }
    setSeatError(null); // clear any previous error
    setBuyInModal({ open: true, seatIndex });
  }, [isAuthenticated, mySeat]);

  // Keep the ref in sync so the canvas click handler always calls the latest version
  useEffect(() => {
    handleSeatClickRef.current = handleSeatClick;
  }, [handleSeatClick]);

  // ─── Join Table ───────────────────────────────────────
  const handleBuyInConfirm = useCallback((buyInAmount) => {
    if (!tableId || !user) return;

    console.log('🃏 Emitting join_table:', { tableId, playerId: user.id, seatIndex: buyInModal.seatIndex, buyIn: buyInAmount });

    const emitted = emit('join_table', {
      tableId,
      playerId: user.id,
      playerName: user.username,
      seatIndex: buyInModal.seatIndex,
      buyIn: buyInAmount,
    }, (response) => {
      console.log('🃏 join_table response:', response);
      if (response?.success) {
        setMySeat(response.seat);
        setMyPlayerId(user.id);
        setStatusMessage('Seated — waiting for game to start');
        setSeatError(null);
        // Close modal only on success
        setBuyInModal({ open: false, seatIndex: -1 });
      } else {
        // Surface the error — keep modal open so user can adjust
        const errMsg = response?.error || 'Could not sit down. Please try again.';
        setSeatError(errMsg);
        setStatusMessage(`Join failed: ${errMsg}`);
        console.error('❌ join_table failed:', errMsg);
      }
    });

    if (!emitted) {
      setSeatError('Not connected to server. Please wait and try again.');
    }
  }, [tableId, user, emit, buyInModal.seatIndex]);

  // ─── Player Action Handler ────────────────────────────
  const handlePlayerAction = useCallback((action, amount) => {
    if (!tableId || !user) return;
    emit('player_action', {
      tableId,
      playerId: user.id,
      action,
      amount: amount || 0,
    }, (response) => {
      if (!response?.success) {
        console.error('❌ Action failed:', response?.error);
      }
    });
  }, [tableId, user, emit]);

  // ─── Game Control ─────────────────────────────────────
  const handleStartGame = useCallback(() => {
    if (!tableId) return;
    emit('start_game', { tableId }, (response) => {
      if (!response?.success) setStatusMessage(`Error: ${response?.error || 'Unknown'}`);
    });
  }, [tableId, emit]);

  // ─── Fullscreen ───────────────────────────────────────
  const toggleFullscreen = () => {
    const container = containerRef.current;
    if (!container) return;
    if (!document.fullscreenElement) {
      container.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const handleFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // ─── Derived State ────────────────────────────────────
  const phase = gameState?.phase || 'waiting';
  const playerCount = gameState?.players?.filter(p => p != null).length || 0;
  const canStart = phase === 'waiting' && playerCount >= 2;
  const isMyTurn = gameState?.currentPlayerIndex >= 0
    && gameState?.players?.[gameState.currentPlayerIndex]?.id === user?.id;
  const myPlayer = user ? gameState?.players?.find(p => p?.id === user.id) : null;
  const isTabletOrMobile = window.innerWidth < 768;

  return (
    <div className="flex flex-col h-full animate-fade-in">
      {/* ─── Orientation Lock Overlay (mobile portrait) ── */}
      {isPortrait && (
        <div className="orientation-overlay md:hidden">
          <Smartphone className="icon w-24 h-24 text-poker-cyan animate-float" />
          <h2>Rotate Your Device</h2>
          <p>
            Please rotate your device to landscape mode for the best poker experience.
          </p>
          <div className="flex items-center gap-4 mt-4">
            <div className="w-16 h-10 rounded-lg border-2 border-poker-cyan/40 flex items-center justify-center bg-poker-bg-800 rotate-90">
              <span className="text-poker-cyan text-lg">♠</span>
            </div>
            <ArrowLeft className="w-6 h-6 text-poker-text-muted rotate-180" />
            <div className="w-16 h-10 rounded-lg border-2 border-poker-cyan border flex items-center justify-center bg-poker-bg-800">
              <span className="text-poker-cyan text-lg">♠</span>
            </div>
          </div>
          <p className="text-[10px] text-poker-text-muted mt-2">
            Landscape mode recommended · Tap to dismiss
          </p>
          <button
            onClick={() => setIsPortrait(false)}
            className="mt-2 text-xs text-poker-text-muted underline hover:text-poker-text-secondary"
          >
            Dismiss (show anyway)
          </button>
        </div>
      )}

      {/* ─── Table Header ────────────────────────── */}
      <div className="flex items-center justify-between px-4 py-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={() => navigate('/')}
            className="btn-secondary py-2 px-3 touch-target"
            aria-label="Back to Lobby"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="text-sm hidden sm:inline">Back</span>
          </button>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-poker-text-primary truncate">
              {gameState?.name || (tableId ? `Table ${tableId.replace('table-', '#')}` : 'Poker Table')}
            </h2>
            <p className="text-[10px] sm:text-xs text-poker-text-muted truncate">
              {statusMessage}
              {playerCount > 0 && ` · ${playerCount} player${playerCount !== 1 ? 's' : ''}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {!isAuthenticated && (
            <button
              onClick={() => setLoginModalOpen(true)}
              className="btn-primary text-xs sm:text-sm touch-target px-3"
              id="btn-login"
            >
              <LogIn className="w-4 h-4" />
              <span className="hidden sm:inline">Sign In</span>
            </button>
          )}
          {isAuthenticated && canStart && (
            <button
              onClick={handleStartGame}
              className="btn-primary text-xs sm:text-sm touch-target px-3"
              id="btn-start-game"
            >
              <Play className="w-4 h-4" />
              <span className="hidden sm:inline">Deal</span>
            </button>
          )}
          {isAuthenticated && (
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-poker-bg-800 border border-white/[0.06]">
              <div className="w-6 h-6 rounded-full bg-poker-cyan/20 border border-poker-cyan/30 flex items-center justify-center text-xs font-bold text-poker-cyan">
                {user?.username?.[0]?.toUpperCase()}
              </div>
              <span className="text-xs text-poker-text-secondary">{user?.username}</span>
            </div>
          )}
          <button
            onClick={() => setIsMuted(!isMuted)}
            className="w-9 h-9 min-w-[44px] min-h-[44px] rounded-xl bg-poker-bg-800 border border-white/[0.06] flex items-center justify-center text-poker-text-secondary hover:text-poker-text-primary hover:border-poker-cyan-border transition-all duration-200"
            aria-label={isMuted ? 'Unmute' : 'Mute'}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            onClick={toggleFullscreen}
            className="w-9 h-9 min-w-[44px] min-h-[44px] rounded-xl bg-poker-bg-800 border border-white/[0.06] flex items-center justify-center text-poker-text-secondary hover:text-poker-text-primary hover:border-poker-cyan-border transition-all duration-200"
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* ─── Canvas Container ────────────────────── */}
      <div
        ref={containerRef}
        className="flex-1 flex items-center justify-center glass-panel overflow-hidden min-h-[200px] relative mx-2 sm:mx-4 mb-1"
      >
        <canvas ref={canvasRef} className="block" />

        {/* Winner overlay */}
        {winnerMessage && (
          <div className="
            absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2
            px-4 sm:px-8 py-3 sm:py-4 rounded-2xl
            bg-poker-bg-900/90 backdrop-blur-xl
            border border-poker-gold/40
            shadow-2xl shadow-amber-500/20
            animate-fade-in
          ">
            <p className="text-lg sm:text-2xl font-bold text-poker-gold text-center">
              🏆 {winnerMessage}
            </p>
          </div>
        )}
      </div>

      {/* ─── My Cards + Action Controls ──────────── */}
      <div className="max-w-lg mx-auto w-full px-2 sm:px-4 pb-2">
        {/* Hole cards HTML overlay */}
        {myCards.length > 0 && (
          <div className="flex items-center justify-center gap-1.5 pb-1.5">
            <span className="text-[10px] text-poker-text-muted mr-1">Your Cards:</span>
            {myCards.map((card, i) => (
              <div
                key={i}
                className={`
                  px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg font-mono font-bold text-sm sm:text-lg
                  bg-white/95 border border-white/20 shadow-card
                  ${['hearts', 'diamonds'].includes(card.suit) ? 'text-red-600' : 'text-gray-900'}
                `}
              >
                {card.value}{' '}
                {card.suit === 'hearts' ? '♥' : card.suit === 'diamonds' ? '♦' : card.suit === 'clubs' ? '♣' : '♠'}
              </div>
            ))}
          </div>
        )}

        {/* Betting action controls */}
        <ActionControls
          isMyTurn={isMyTurn}
          myPlayer={myPlayer}
          gameState={gameState}
          tableId={tableId}
          onAction={handlePlayerAction}
        />
      </div>

      {/* ─── Modals ──────────────────────────────── */}
      {/* Seat join error toast */}
      {seatError && !buyInModal.open && (
        <div
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] animate-fade-in
            px-4 py-3 rounded-xl max-w-sm w-[90vw]
            bg-poker-red/20 border border-poker-red/40 backdrop-blur-xl
            text-sm text-poker-red font-medium text-center shadow-2xl"
          onClick={() => setSeatError(null)}
        >
          ⚠️ {seatError}
          <span className="block text-[10px] text-poker-red/60 mt-0.5">Tap to dismiss</span>
        </div>
      )}

      <BuyInModal
        isOpen={buyInModal.open}
        onClose={() => { setBuyInModal({ open: false, seatIndex: -1 }); setSeatError(null); }}
        seatIndex={buyInModal.seatIndex}
        tableName={gameState?.name || tableMetadata?.name || 'Poker Table'}
        minBuyIn={gameState?.minBuyIn ?? tableMetadata?.minBuyIn ?? 500}
        maxBuyIn={gameState?.maxBuyIn ?? tableMetadata?.maxBuyIn ?? 10000}
        userBalance={user?.chipBalance || 0}
        onConfirm={handleBuyInConfirm}
        seatError={seatError}
      />
      <LoginModal isOpen={loginModalOpen} onClose={() => setLoginModalOpen(false)} />
    </div>
  );
}
