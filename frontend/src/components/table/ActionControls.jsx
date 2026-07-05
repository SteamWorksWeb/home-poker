/**
 * ActionControls — Mobile-First Betting Action Controls
 *
 * Renders Fold / Check|Call / Raise buttons + raise slider.
 * Only visible when it's the current user's turn (isMyTurn prop).
 *
 * Mobile-First Features:
 * - All buttons minimum 44×44px touch targets
 * - Large, thumb-reachable layout at bottom of screen
 * - Touch-friendly raise slider with 28px thumb
 * - Dynamic Check/Call label based on outstanding bet
 * - Raise slider with min-raise enforcement (2× current bet)
 * - All-in button for short stacks
 * - Pre-action quick buttons (½ pot, ¾ pot, pot)
 * - Animated entrance when it becomes your turn
 */

import React, { useState, useEffect, useCallback } from 'react';
import { X, Check, ArrowUp, Zap, ChevronDown, ChevronUp } from 'lucide-react';

export default function ActionControls({
  isMyTurn = false,
  myPlayer = null,     // { id, chips, currentBet, ... }
  gameState = null,    // { currentBet, pot, stakes, phase }
  tableId,
  onAction,            // (action, amount?) => void
}) {
  const [showRaise, setShowRaise] = useState(false);
  const [raiseAmount, setRaiseAmount] = useState(0);

  // Derived values
  const tableBet = gameState?.currentBet || 0;
  const myBet = myPlayer?.currentBet || 0;
  const myChips = myPlayer?.chips || 0;
  const pot = gameState?.pot || 0;
  const bigBlind = gameState?.stakes?.bigBlind || 20;
  const smallBlind = gameState?.stakes?.smallBlind || 10;

  const callAmount = Math.min(tableBet - myBet, myChips);
  const canCheck = tableBet <= myBet;
  const minRaise = Math.min(tableBet * 2 || bigBlind, myChips + myBet);
  const maxRaise = myChips + myBet; // All-in
  const isShortStack = myChips <= callAmount;

  // Reset raise panel when turn changes
  useEffect(() => {
    if (isMyTurn) {
      setShowRaise(false);
      setRaiseAmount(Math.max(minRaise, tableBet * 2 || bigBlind));
    }
  }, [isMyTurn, tableBet, minRaise, bigBlind]);

  const handleFold = useCallback(() => {
    onAction?.('fold');
  }, [onAction]);

  const handleCheckCall = useCallback(() => {
    onAction?.(canCheck ? 'check' : 'call');
  }, [onAction, canCheck]);

  const handleRaise = useCallback(() => {
    onAction?.('raise', raiseAmount);
    setShowRaise(false);
  }, [onAction, raiseAmount]);

  const handleAllIn = useCallback(() => {
    onAction?.('raise', maxRaise);
    setShowRaise(false);
  }, [onAction, maxRaise]);

  if (!isMyTurn || !myPlayer || !gameState) return null;

  const phase = gameState.phase;
  if (phase === 'waiting' || phase === 'showdown') return null;

  const raiseSliderMin = minRaise;
  const raiseSliderMax = maxRaise;
  const raisePercent = raiseSliderMax > raiseSliderMin
    ? ((raiseAmount - raiseSliderMin) / (raiseSliderMax - raiseSliderMin)) * 100
    : 100;

  return (
    <div className="animate-fade-in">
      {/* ─── Raise Slider Panel ─────────────────────── */}
      {showRaise && (
        <div className="
          mb-2 p-3 sm:p-4 rounded-2xl
          bg-poker-bg-800/95 backdrop-blur-xl
          border border-white/[0.08]
          shadow-2xl shadow-black/30
          animate-fade-in
        ">
          {/* Header with amount display */}
          <div className="flex items-center justify-between mb-2 sm:mb-3">
            <span className="text-sm font-semibold text-poker-text-primary">Raise To</span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setRaiseAmount((v) => Math.max(raiseSliderMin, v - bigBlind))}
                className="w-8 h-8 min-w-[44px] min-h-[44px] rounded-lg bg-poker-bg-900 border border-white/[0.06] flex items-center justify-center text-poker-text-muted hover:text-poker-text-primary transition-all"
                aria-label="Decrease raise by big blind"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
              <div className="
                px-3 sm:px-4 py-2 rounded-lg min-w-[80px] text-center
                bg-poker-bg-900/80 border border-white/[0.08]
                text-lg sm:text-xl font-bold text-poker-text-primary tabular-nums
              ">
                {raiseAmount.toLocaleString()}
              </div>
              <button
                onClick={() => setRaiseAmount((v) => Math.min(raiseSliderMax, v + bigBlind))}
                className="w-8 h-8 min-w-[44px] min-h-[44px] rounded-lg bg-poker-bg-900 border border-white/[0.06] flex items-center justify-center text-poker-text-muted hover:text-poker-text-primary transition-all"
                aria-label="Increase raise by big blind"
              >
                <ChevronUp className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* ─── Touch-Friendly Raise Slider ────────── */}
          <div className="relative px-1 mb-2 sm:mb-3">
            <input
              type="range"
              min={raiseSliderMin}
              max={raiseSliderMax}
              step={bigBlind}
              value={raiseAmount}
              onChange={(e) => setRaiseAmount(Number(e.target.value))}
              className="raise-slider w-full h-2"
              aria-label="Raise amount slider"
            />
            <div
              className="absolute top-1/2 left-[4px] h-2 rounded-full bg-gradient-to-r from-poker-amber to-orange-400 pointer-events-none -translate-y-1/2"
              style={{ width: `calc(${raisePercent}% - 8px)` }}
            />
          </div>

          {/* Quick Amount Buttons */}
          <div className="flex gap-1.5 sm:gap-2 mb-2 sm:mb-3">
            {[
              { label: 'Min', value: raiseSliderMin },
              { label: '½ Pot', value: Math.max(raiseSliderMin, Math.floor(myBet + pot / 2)) },
              { label: '¾ Pot', value: Math.max(raiseSliderMin, Math.floor(myBet + (pot * 3) / 4)) },
              { label: 'Pot', value: Math.max(raiseSliderMin, Math.min(myBet + pot, raiseSliderMax)) },
            ].map(({ label, value }) => (
              <button
                key={label}
                onClick={() => setRaiseAmount(Math.min(value, raiseSliderMax))}
                className={`
                  flex-1 py-2.5 min-h-[44px] text-xs font-medium rounded-lg
                  border transition-all duration-200
                  ${raiseAmount === Math.min(value, raiseSliderMax)
                    ? 'bg-poker-amber/15 border-poker-amber/30 text-poker-amber'
                    : 'bg-poker-bg-900/40 border-white/[0.06] text-poker-text-muted hover:text-poker-text-secondary hover:border-white/[0.12]'
                  }
                `}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Confirm Raise + All In */}
          <div className="flex gap-2">
            <button
              onClick={handleRaise}
              disabled={raiseAmount < raiseSliderMin}
              className="
                flex-1 py-3 min-h-[48px] rounded-xl text-sm font-semibold
                bg-gradient-to-r from-poker-amber to-orange-500
                text-white hover:shadow-neon-amber
                transition-all duration-200
                active:scale-[0.98]
                disabled:opacity-50 disabled:cursor-not-allowed
              "
            >
              Raise to {raiseAmount.toLocaleString()}
            </button>
            <button
              onClick={handleAllIn}
              className="
                px-4 py-3 min-h-[48px] min-w-[48px] rounded-xl text-sm font-bold
                bg-poker-red/20 border border-poker-red/40 text-poker-red
                hover:bg-poker-red/30 hover:border-poker-red/60
                transition-all duration-200
                active:scale-[0.98]
                flex items-center gap-1.5
              "
              aria-label="All in"
            >
              <Zap className="w-4 h-4" />
              All In
            </button>
          </div>
        </div>
      )}

      {/* ─── Main Action Buttons (Mobile-Optimized) ── */}
      <div className="flex items-stretch gap-1.5 sm:gap-2">
        {/* FOLD */}
        <button
          onClick={handleFold}
          className="
            flex-1 py-3 sm:py-3.5 min-h-[48px] px-3 sm:px-4 rounded-xl
            bg-poker-bg-800 border border-red-500/30
            text-red-400 font-semibold text-sm sm:text-base
            hover:bg-red-500/10 hover:border-red-500/50
            transition-all duration-200
            active:scale-[0.97]
            flex items-center justify-center gap-1.5 sm:gap-2
          "
          id="btn-fold"
          aria-label="Fold"
        >
          <X className="w-5 h-5 sm:w-4 sm:h-4" />
          <span className="text-sm sm:text-base">Fold</span>
        </button>

        {/* CHECK or CALL */}
        <button
          onClick={handleCheckCall}
          className={`
            flex-1 py-3 sm:py-3.5 min-h-[48px] px-3 sm:px-4 rounded-xl font-semibold text-sm sm:text-base
            transition-all duration-200 active:scale-[0.97]
            flex items-center justify-center gap-1.5 sm:gap-2
            ${canCheck
              ? 'bg-poker-bg-800 border border-poker-cyan-border text-poker-cyan hover:bg-poker-cyan/10'
              : 'bg-gradient-to-r from-poker-cyan to-emerald-400 text-poker-bg-900 hover:shadow-glow-cyan'
            }
          `}
          id="btn-check-call"
          aria-label={canCheck ? 'Check' : 'Call'}
        >
          <Check className="w-5 h-5 sm:w-4 sm:h-4" />
          <span className="text-sm sm:text-base">
            {canCheck ? 'Check' : `Call ${callAmount.toLocaleString()}`}
          </span>
        </button>

        {/* RAISE toggle — becomes ALL IN if short stack */}
        <button
          onClick={isShortStack ? handleAllIn : () => setShowRaise((v) => !v)}
          className={`
            flex-1 py-3 sm:py-3.5 min-h-[48px] px-3 sm:px-4 rounded-xl font-semibold text-sm sm:text-base
            border transition-all duration-200 active:scale-[0.97]
            flex items-center justify-center gap-1.5 sm:gap-2
            ${isShortStack
              ? 'bg-poker-red/20 border-poker-red/40 text-poker-red hover:bg-poker-red/30'
              : showRaise
                ? 'bg-poker-amber/15 border-poker-amber/40 text-poker-amber'
                : 'bg-poker-bg-800 border-poker-amber/30 text-poker-amber hover:bg-poker-amber/10 hover:border-poker-amber/50'
            }
          `}
          id="btn-raise"
          aria-label={isShortStack ? 'All in' : 'Raise'}
        >
          {isShortStack ? (
            <>
              <Zap className="w-5 h-5 sm:w-4 sm:h-4" />
              <span className="text-sm sm:text-base">All In</span>
            </>
          ) : (
            <>
              <ArrowUp className="w-5 h-5 sm:w-4 sm:h-4" />
              <span className="text-sm sm:text-base">Raise</span>
            </>
          )}
        </button>
      </div>

      {/* ─── Status bar ────────────────────────────── */}
      <div className="flex justify-between items-center mt-1.5 sm:mt-2 px-1">
        <span className="text-[10px] sm:text-[11px] text-poker-text-muted">
          Stack: <span className="text-poker-text-secondary font-semibold">{myChips.toLocaleString()}</span>
        </span>
        <span className="text-[10px] sm:text-[11px] text-poker-text-muted">
          Pot: <span className="text-poker-gold font-semibold">{pot.toLocaleString()}</span>
          {tableBet > 0 && (
            <> · Bet: <span className="text-poker-text-secondary font-semibold">{tableBet.toLocaleString()}</span></>
          )}
        </span>
      </div>
    </div>
  );
}
