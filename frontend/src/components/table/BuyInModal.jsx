/**
 * BuyInModal — Seat selection and chip buy-in modal.
 *
 * Triggered when a player clicks an "Open" seat on the canvas.
 * Displays:
 * - Selected seat number
 * - Current chip balance
 * - Buy-in amount slider (min/max from table config)
 * - Confirm button that emits JOIN_TABLE via socket
 *
 * Premium dark glassmorphism style with a slider that matches the cyan accent.
 */

import React, { useState, useCallback, useEffect } from 'react';
import { X, ChevronUp, ChevronDown } from 'lucide-react';

export default function BuyInModal({
  isOpen,
  onClose,
  seatIndex,
  tableName,
  minBuyIn = 500,
  maxBuyIn = 10000,
  userBalance = 0,
  onConfirm, // (buyInAmount) => void
  seatError = null, // Error message from backend, shown inline
}) {
  // Clamp max to user's actual balance
  const effectiveMax = Math.min(maxBuyIn, userBalance);
  const canAfford = userBalance >= minBuyIn;

  const [buyIn, setBuyIn] = useState(Math.max(minBuyIn, Math.floor(effectiveMax / 2)));
  const [isJoining, setIsJoining] = useState(false);

  // Reset joining state when seatError appears (means response came back)
  useEffect(() => {
    if (seatError) setIsJoining(false);
  }, [seatError]);

  // Reset when modal opens for a new seat
  useEffect(() => {
    if (isOpen) {
      setBuyIn(Math.max(minBuyIn, Math.floor(effectiveMax / 2)));
      setIsJoining(false); // reset joining state on open
    }
  }, [isOpen, minBuyIn, effectiveMax]);

  const handleSliderChange = (e) => {
    setBuyIn(Number(e.target.value));
  };

  const incrementBy = useCallback((amount) => {
    setBuyIn((prev) => Math.min(effectiveMax, Math.max(minBuyIn, prev + amount)));
  }, [effectiveMax, minBuyIn]);

  const handleConfirm = () => {
    if (!canAfford || isJoining) return;
    setIsJoining(true);
    onConfirm?.(buyIn);
    // Reset joining state after 5s in case there's no response
    setTimeout(() => setIsJoining(false), 5000);
  };

  if (!isOpen) return null;

  const percentage = effectiveMax > minBuyIn
    ? ((buyIn - minBuyIn) / (effectiveMax - minBuyIn)) * 100
    : 100;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="
        relative z-10 w-full max-w-sm mx-4
        bg-poker-bg-800/95 backdrop-blur-xl
        border border-white/[0.08] rounded-2xl
        shadow-2xl shadow-black/40
        animate-fade-in
      ">
        {/* Header */}
        <div className="flex items-center justify-between p-5 pb-3">
          <div>
            <h3 className="text-lg font-bold text-poker-text-primary">Take a Seat</h3>
            <p className="text-xs text-poker-text-muted mt-0.5">{tableName || 'Poker Table'}</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-poker-text-muted hover:text-poker-text-primary hover:bg-white/[0.06] transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 pb-5 space-y-5">
          {/* Seat Info */}
          <div className="flex items-center gap-3 p-3 rounded-xl bg-poker-bg-900/50 border border-white/[0.04]">
            <div className="
              w-10 h-10 rounded-full flex items-center justify-center
              bg-poker-cyan/10 border border-poker-cyan/30
              text-poker-cyan font-bold text-sm
            ">
              {seatIndex + 1}
            </div>
            <div>
              <span className="text-sm font-medium text-poker-text-primary">Seat {seatIndex + 1}</span>
              <p className="text-xs text-poker-text-muted">Currently open</p>
            </div>
          </div>

          {/* Balance Display */}
          <div className="flex justify-between items-center text-sm">
            <span className="text-poker-text-muted">Your Balance</span>
            <span className="font-bold text-poker-gold">
              <span className="text-xs mr-1 opacity-60">♦</span>
              {userBalance.toLocaleString()}
            </span>
          </div>

          {!canAfford ? (
            /* Insufficient funds */
            <div className="text-center py-4">
              <p className="text-red-400 text-sm font-medium">Insufficient Chips</p>
              <p className="text-xs text-poker-text-muted mt-1">
                Minimum buy-in is {minBuyIn.toLocaleString()} chips.
                Your balance: {userBalance.toLocaleString()}.
              </p>
            </div>
          ) : (
            <>
              {/* Buy-In Amount */}
              <div>
                <div className="flex justify-between items-center mb-3">
                  <span className="text-xs font-medium text-poker-text-muted">Buy-In Amount</span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => incrementBy(-100)}
                      className="w-6 h-6 rounded-md bg-poker-bg-900 border border-white/[0.06] flex items-center justify-center text-poker-text-muted hover:text-poker-text-primary hover:border-poker-cyan-border transition-all text-xs"
                    >
                      <ChevronDown className="w-3 h-3" />
                    </button>
                    <div className="
                      px-3 py-1 rounded-lg min-w-[80px] text-center
                      bg-poker-bg-900/80 border border-white/[0.08]
                      text-lg font-bold text-poker-text-primary
                      tabular-nums
                    ">
                      {buyIn.toLocaleString()}
                    </div>
                    <button
                      onClick={() => incrementBy(100)}
                      className="w-6 h-6 rounded-md bg-poker-bg-900 border border-white/[0.06] flex items-center justify-center text-poker-text-muted hover:text-poker-text-primary hover:border-poker-cyan-border transition-all text-xs"
                    >
                      <ChevronUp className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Slider */}
                <div className="relative px-1">
                  <input
                    type="range"
                    min={minBuyIn}
                    max={effectiveMax}
                    step={100}
                    value={buyIn}
                    onChange={handleSliderChange}
                    className="buy-in-slider w-full"
                  />
                  {/* Track progress fill */}
                  <div
                    className="absolute top-1/2 left-1 h-1.5 rounded-full bg-gradient-to-r from-poker-cyan to-emerald-400 pointer-events-none -translate-y-1/2"
                    style={{ width: `calc(${percentage}% - 8px)` }}
                  />
                </div>

                {/* Min / Max labels */}
                <div className="flex justify-between mt-1.5 text-[10px] text-poker-text-muted/60">
                  <span>{minBuyIn.toLocaleString()}</span>
                  <span>{effectiveMax.toLocaleString()}</span>
                </div>
              </div>

              {/* Quick Amount Buttons */}
              <div className="flex gap-2">
                {[
                  { label: 'Min', value: minBuyIn },
                  { label: '¼', value: Math.floor(effectiveMax * 0.25) },
                  { label: '½', value: Math.floor(effectiveMax * 0.5) },
                  { label: 'Max', value: effectiveMax },
                ].map(({ label, value }) => (
                  <button
                    key={label}
                    onClick={() => setBuyIn(Math.max(minBuyIn, value))}
                    className={`
                      flex-1 py-1.5 text-xs font-medium rounded-lg
                      border transition-all duration-200
                      ${buyIn === Math.max(minBuyIn, value)
                        ? 'bg-poker-cyan/15 border-poker-cyan/30 text-poker-cyan'
                        : 'bg-poker-bg-900/40 border-white/[0.06] text-poker-text-muted hover:text-poker-text-secondary hover:border-white/[0.12]'
                      }
                    `}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Error message from server */}
              {seatError && (
                <div className="px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/20 text-xs text-red-400">
                  ⚠️ {seatError}
                </div>
              )}

              {/* Confirm Button */}
              <button
                onClick={handleConfirm}
                disabled={isJoining}
                className="
                  w-full py-3 rounded-xl text-sm font-semibold
                  bg-gradient-to-r from-poker-cyan to-emerald-400
                  text-poker-bg-900 hover:shadow-glow-cyan
                  transition-all duration-300
                  active:scale-[0.98]
                  disabled:opacity-60 disabled:cursor-not-allowed
                "
              >
                {isJoining ? 'Joining...' : `Sit Down · ${buyIn.toLocaleString()} chips`}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
