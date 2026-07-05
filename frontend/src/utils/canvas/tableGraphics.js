/**
 * Table Graphics — Poker Table Drawing Functions
 *
 * Pure drawing functions that render poker table elements onto a 2D canvas.
 * All positions are calculated relative to canvas dimensions for responsive scaling.
 * No React or framework dependencies — this is a pure rendering module.
 *
 * Includes:
 * - Felt table with wood rail
 * - 9-seat layout
 * - Pot display
 * - Community card area
 * - drawCard() — "programmer art" playing cards with suit symbols
 * - Hole card rendering at seat positions
 * - Dealer button
 */

// ─── Colors ───────────────────────────────────────────────────
const COLORS = {
  felt: {
    primary: '#1a6b3c',
    light: '#22804a',
    dark: '#0e4d2a',
    border: '#2d8f54',
    pattern: 'rgba(0, 0, 0, 0.04)',
  },
  wood: {
    primary: '#2c1810',
    light: '#3d2419',
    dark: '#1a0e09',
    accent: '#4a3020',
  },
  seat: {
    empty: {
      fill: 'rgba(15, 21, 38, 0.6)',
      border: 'rgba(255, 255, 255, 0.1)',
      text: 'rgba(255, 255, 255, 0.3)',
    },
    occupied: {
      fill: 'rgba(0, 229, 255, 0.08)',
      border: 'rgba(0, 229, 255, 0.3)',
      text: '#e8eaf6',
    },
    active: {
      fill: 'rgba(0, 229, 255, 0.15)',
      border: '#00e5ff',
      text: '#ffffff',
    },
    folded: {
      fill: 'rgba(255, 255, 255, 0.03)',
      border: 'rgba(255, 255, 255, 0.06)',
      text: 'rgba(255, 255, 255, 0.2)',
    },
  },
  pot: {
    bg: 'rgba(0, 0, 0, 0.3)',
    text: '#ffab00',
    label: 'rgba(255, 255, 255, 0.5)',
  },
  card: {
    bg: '#ffffff',
    back: '#1a237e',
    backPattern: '#283593',
    shadow: 'rgba(0, 0, 0, 0.35)',
    red: '#d50000',
    black: '#212121',
    border: 'rgba(0, 0, 0, 0.12)',
  },
  dealer: {
    bg: '#ffab00',
    text: '#1a0e09',
  },
  text: {
    primary: '#e8eaf6',
    muted: 'rgba(255, 255, 255, 0.4)',
  },
};

// ─── Suit Symbols ─────────────────────────────────────────────
const SUIT_SYMBOLS = {
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
  spades: '♠',
};

const RED_SUITS = new Set(['hearts', 'diamonds']);

// ─── 9-Seat Positions (evenly distributed around full ellipse) ─
// The table felt ellipse is rx=0.40, ry=0.34 (in normalized coords).
// To keep seats equidistant from the rail on a 16:9 canvas, we use
// separate x/y radii: gap_x = (0.445-0.40)*W and gap_y = (0.42-0.34)*H
// both equal ~72px on a 1600×900 canvas.
const NUM_SEATS = 9;
const SEAT_RX = 0.445;
const SEAT_RY = 0.42;
const SEAT_POSITIONS = Array.from({ length: NUM_SEATS }, (_, i) => {
  const angle = (i * 2 * Math.PI) / NUM_SEATS + Math.PI / 2;
  return {
    x: 0.50 + SEAT_RX * Math.cos(angle),
    y: 0.50 + SEAT_RY * Math.sin(angle),
  };
});

// ─── Helpers ──────────────────────────────────────────────────

function formatChips(amount) {
  if (amount >= 1000000) return `${(amount / 1000000).toFixed(1)}M`;
  if (amount >= 1000) return `${(amount / 1000).toFixed(1)}K`;
  return amount.toString();
}

/**
 * Draw a rounded rectangle path (utility — does not fill/stroke).
 */
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

// ─── Card Drawing ─────────────────────────────────────────────

/**
 * Draw a single playing card face-up ("programmer art" style).
 * White rounded rectangle with suit symbol and value text.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x - Top-left X
 * @param {number} y - Top-left Y
 * @param {number} w - Card width
 * @param {number} h - Card height
 * @param {string} suit - 'hearts' | 'diamonds' | 'clubs' | 'spades'
 * @param {string} value - '2'-'10', 'J', 'Q', 'K', 'A'
 */
export function drawCard(ctx, x, y, w, h, suit, value) {
  const r = Math.max(w * 0.08, 2);
  const isRed = RED_SUITS.has(suit);
  const suitSymbol = SUIT_SYMBOLS[suit] || '?';
  const displayValue = value === '10' ? '10' : value;

  ctx.save();

  // ─── Card Shadow ─────────────────────────────────
  ctx.shadowColor = COLORS.card.shadow;
  ctx.shadowBlur = Math.max(w * 0.15, 3);
  ctx.shadowOffsetX = 1;
  ctx.shadowOffsetY = 2;

  // ─── Card Background ────────────────────────────
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = COLORS.card.bg;
  ctx.fill();

  // Turn off shadow for text and border
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;

  // ─── Card Border ─────────────────────────────────
  roundRect(ctx, x, y, w, h, r);
  ctx.strokeStyle = COLORS.card.border;
  ctx.lineWidth = 1;
  ctx.stroke();

  // ─── Text Color ──────────────────────────────────
  const textColor = isRed ? COLORS.card.red : COLORS.card.black;
  ctx.fillStyle = textColor;

  // ─── Top-Left: Value + Suit ──────────────────────
  const fontSize = Math.max(w * 0.3, 8);
  const suitFontSize = Math.max(w * 0.25, 7);
  const padding = w * 0.12;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = `bold ${fontSize}px 'Inter', sans-serif`;
  ctx.fillText(displayValue, x + padding, y + padding);

  ctx.font = `${suitFontSize}px 'Inter', sans-serif`;
  ctx.fillText(suitSymbol, x + padding, y + padding + fontSize * 0.9);

  // ─── Center: Large Suit Symbol ───────────────────
  const centerFontSize = Math.max(w * 0.45, 12);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `${centerFontSize}px 'Inter', sans-serif`;
  ctx.fillText(suitSymbol, x + w / 2, y + h / 2 + h * 0.03);

  // ─── Bottom-Right: Value + Suit (inverted) ──────
  ctx.save();
  ctx.translate(x + w - padding, y + h - padding);
  ctx.rotate(Math.PI);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = `bold ${fontSize}px 'Inter', sans-serif`;
  ctx.fillText(displayValue, 0, 0);
  ctx.font = `${suitFontSize}px 'Inter', sans-serif`;
  ctx.fillText(suitSymbol, 0, fontSize * 0.9);
  ctx.restore();

  ctx.restore();
}

/**
 * Draw a face-down card (card back).
 */
export function drawCardBack(ctx, x, y, w, h) {
  const r = Math.max(w * 0.08, 2);

  ctx.save();

  // Shadow
  ctx.shadowColor = COLORS.card.shadow;
  ctx.shadowBlur = Math.max(w * 0.15, 3);
  ctx.shadowOffsetX = 1;
  ctx.shadowOffsetY = 2;

  // Card shape
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = COLORS.card.back;
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;

  // Border
  roundRect(ctx, x, y, w, h, r);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Inner pattern — diamond grid
  const inset = w * 0.12;
  const innerW = w - inset * 2;
  const innerH = h - inset * 2;
  const ix = x + inset;
  const iy = y + inset;

  roundRect(ctx, ix, iy, innerW, innerH, r * 0.6);
  ctx.strokeStyle = COLORS.card.backPattern;
  ctx.lineWidth = 1;
  ctx.stroke();

  // Center emblem
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold ${Math.max(w * 0.35, 10)}px 'Inter', sans-serif`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.fillText('♠', x + w / 2, y + h / 2);

  ctx.restore();
}

// ─── Table Drawing ────────────────────────────────────────────

/**
 * Draw the poker table oval with felt texture and wood rail.
 */
export function drawTable(ctx, width, height) {
  const cx = width / 2;
  const cy = height / 2;
  const rx = width * 0.40;
  const ry = height * 0.34;

  // ─── Outer Wood Rail ─────────────────────────────────
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx + 14, ry + 14, 0, 0, Math.PI * 2);
  const railGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rx, ry) + 20);
  railGrad.addColorStop(0, COLORS.wood.light);
  railGrad.addColorStop(0.7, COLORS.wood.primary);
  railGrad.addColorStop(1, COLORS.wood.dark);
  ctx.fillStyle = railGrad;
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(cx, cy, rx + 14, ry + 14, 0, 0, Math.PI * 2);
  ctx.strokeStyle = COLORS.wood.accent;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // ─── Inner Felt ──────────────────────────────────────
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);

  const feltGrad = ctx.createRadialGradient(cx, cy * 0.9, 0, cx, cy, Math.max(rx, ry));
  feltGrad.addColorStop(0, COLORS.felt.light);
  feltGrad.addColorStop(0.6, COLORS.felt.primary);
  feltGrad.addColorStop(1, COLORS.felt.dark);
  ctx.fillStyle = feltGrad;
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.strokeStyle = COLORS.felt.border;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // ─── Subtle Felt Pattern ──────────────────────────────
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx - 2, ry - 2, 0, 0, Math.PI * 2);
  ctx.clip();

  ctx.strokeStyle = COLORS.felt.pattern;
  ctx.lineWidth = 0.5;
  for (let i = -width; i < width * 2; i += 20) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + height, height);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draw seat placeholders around the table.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} width
 * @param {number} height
 * @param {Array<object|null>} players - Sparse array (null = empty seat)
 * @param {object} [options]
 * @param {number} [options.dealerIndex] - Seat index of the dealer button
 * @param {number} [options.currentPlayerIndex] - Seat index of the active player
 * @param {string} [options.phase] - Current game phase
 */
export function drawSeats(ctx, width, height, players = [], options = {}) {
  const { dealerIndex = -1, currentPlayerIndex = -1, phase = 'waiting' } = options;
  const seatRadius = Math.min(width, height) * 0.055;

  SEAT_POSITIONS.forEach((pos, index) => {
    const x = pos.x * width;
    const y = pos.y * height;
    const player = players[index] || null;
    const isOccupied = player !== null;
    const isActive = index === currentPlayerIndex && phase !== 'waiting';
    const isFolded = player?.isFolded;

    let colors;
    if (isFolded) {
      colors = COLORS.seat.folded;
    } else if (isActive) {
      colors = COLORS.seat.active;
    } else if (isOccupied) {
      colors = COLORS.seat.occupied;
    } else {
      colors = COLORS.seat.empty;
    }

    ctx.save();

    // Glow effect for active player
    if (isActive) {
      ctx.shadowColor = 'rgba(0, 229, 255, 0.5)';
      ctx.shadowBlur = 20;
    } else if (isOccupied && !isFolded) {
      ctx.shadowColor = 'rgba(0, 229, 255, 0.2)';
      ctx.shadowBlur = 10;
    }

    ctx.beginPath();
    ctx.arc(x, y, seatRadius, 0, Math.PI * 2);
    ctx.fillStyle = colors.fill;
    ctx.fill();
    ctx.strokeStyle = colors.border;
    ctx.lineWidth = isActive ? 2.5 : 1.5;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // ─── Seat Content ────────────────────────────────
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (isOccupied) {
      const nameDisplay = player.name || '?';
      const initial = nameDisplay[0]?.toUpperCase() || '?';

      // Player initial
      ctx.font = `bold ${seatRadius * 0.7}px Inter, sans-serif`;
      ctx.fillStyle = colors.text;
      ctx.globalAlpha = isFolded ? 0.4 : 1;
      ctx.fillText(initial, x, y - seatRadius * 0.15);

      // Chip count
      ctx.font = `${seatRadius * 0.35}px Inter, sans-serif`;
      ctx.fillStyle = COLORS.pot.text;
      ctx.fillText(formatChips(player.chips || 0), x, y + seatRadius * 0.4);
      ctx.globalAlpha = 1;
    } else {
      ctx.font = `${seatRadius * 0.45}px Inter, sans-serif`;
      ctx.fillStyle = colors.text;
      ctx.fillText(`${index + 1}`, x, y - seatRadius * 0.1);

      ctx.font = `${seatRadius * 0.3}px Inter, sans-serif`;
      ctx.fillStyle = COLORS.text.muted;
      ctx.fillText('Open', x, y + seatRadius * 0.35);
    }

    ctx.restore();
  });

  // ─── Dealer Button ─────────────────────────────────
  if (dealerIndex >= 0 && dealerIndex < SEAT_POSITIONS.length) {
    const dPos = SEAT_POSITIONS[dealerIndex];
    const dx = dPos.x * width;
    const dy = dPos.y * height;
    const btnRadius = seatRadius * 0.3;

    // Position the dealer button slightly offset toward the table center
    const cx = width / 2;
    const cy = height / 2;
    const angle = Math.atan2(cy - dy, cx - dx);
    const offsetX = dx + Math.cos(angle) * (seatRadius + btnRadius + 4);
    const offsetY = dy + Math.sin(angle) * (seatRadius + btnRadius + 4);

    ctx.save();
    ctx.beginPath();
    ctx.arc(offsetX, offsetY, btnRadius, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.dealer.bg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold ${btnRadius * 1.1}px Inter, sans-serif`;
    ctx.fillStyle = COLORS.dealer.text;
    ctx.fillText('D', offsetX, offsetY);
    ctx.restore();
  }
}

/**
 * Draw the pot display in the center of the table.
 */
export function drawPot(ctx, width, height, amount = 0) {
  if (amount <= 0) return;

  const cx = width / 2;
  const cy = height / 2;
  const boxWidth = Math.min(width * 0.18, 160);
  const boxHeight = Math.min(height * 0.1, 50);

  ctx.save();

  roundRect(ctx, cx - boxWidth / 2, cy - boxHeight / 2, boxWidth, boxHeight, 8);
  ctx.fillStyle = COLORS.pot.bg;
  ctx.fill();

  // "POT" label
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${boxHeight * 0.25}px Inter, sans-serif`;
  ctx.fillStyle = COLORS.pot.label;
  ctx.fillText('POT', cx, cy - boxHeight * 0.15);

  // Amount
  ctx.font = `bold ${boxHeight * 0.38}px Inter, sans-serif`;
  ctx.fillStyle = COLORS.pot.text;
  ctx.fillText(formatChips(amount), cx, cy + boxHeight * 0.18);

  ctx.restore();
}

/**
 * Draw community cards in the center of the table.
 * Shows actual card faces for dealt cards, dashed outlines for remaining.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} width
 * @param {number} height
 * @param {Array<{ suit: string, value: string }>} cards - Community cards dealt so far (0-5)
 */
export function drawCommunityArea(ctx, width, height, cards = []) {
  const cx = width / 2;
  const cy = height / 2 - height * 0.12;
  const cardWidth = Math.min(width * 0.055, 50);
  const cardHeight = cardWidth * 1.4;
  const gap = cardWidth * 0.2;
  const totalWidth = 5 * cardWidth + 4 * gap;
  const startX = cx - totalWidth / 2;

  for (let i = 0; i < 5; i++) {
    const x = startX + i * (cardWidth + gap);
    const y = cy - cardHeight / 2;

    if (i < cards.length) {
      // Draw actual card face
      drawCard(ctx, x, y, cardWidth, cardHeight, cards[i].suit, cards[i].value);
    } else {
      // Draw empty placeholder (dashed outline)
      ctx.save();
      roundRect(ctx, x, y, cardWidth, cardHeight, Math.max(cardWidth * 0.08, 2));
      ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.fill();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }
}

/**
 * Draw hole cards at each occupied seat.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} width
 * @param {number} height
 * @param {Array<object|null>} players - Sparse player array
 * @param {Array<{ suit: string, value: string }>} myCards - The local player's hole cards
 * @param {string|null} myPlayerId - The local player's ID (to show face-up cards)
 */
export function drawHoleCards(ctx, width, height, players = [], myCards = [], myPlayerId = null) {
  const cardWidth = Math.min(width * 0.04, 36);
  const cardHeight = cardWidth * 1.4;
  const overlap = cardWidth * 0.4; // Cards overlap slightly

  SEAT_POSITIONS.forEach((pos, index) => {
    const player = players[index];
    if (!player || player.isFolded) return;
    if ((player.cardCount || 0) === 0) return;

    const seatX = pos.x * width;
    const seatY = pos.y * height;
    const seatRadius = Math.min(width, height) * 0.055;

    // Position cards just above/below the seat depending on position
    const isTopHalf = pos.y < 0.5;
    const cardsY = isTopHalf
      ? seatY + seatRadius + 4
      : seatY - seatRadius - cardHeight - 4;
    const cardsX = seatX - (cardWidth + overlap) / 2;

    const isMe = player.id === myPlayerId;

    if (isMe && myCards.length === 2) {
      // Show MY cards face-up
      drawCard(ctx, cardsX, cardsY, cardWidth, cardHeight, myCards[0].suit, myCards[0].value);
      drawCard(ctx, cardsX + overlap, cardsY, cardWidth, cardHeight, myCards[1].suit, myCards[1].value);
    } else {
      // Show opponent cards face-down
      drawCardBack(ctx, cardsX, cardsY, cardWidth, cardHeight);
      drawCardBack(ctx, cardsX + overlap, cardsY, cardWidth, cardHeight);
    }
  });
}

// ─── Player Bets ──────────────────────────────────────────────

/**
 * Draw each player's current bet amount between their seat and the table center.
 * Shows a small chip icon + amount text.
 */
export function drawPlayerBets(ctx, width, height, players = []) {
  const cx = width / 2;
  const cy = height / 2;

  SEAT_POSITIONS.forEach((pos, index) => {
    const player = players[index];
    if (!player || player.currentBet <= 0) return;

    const seatX = pos.x * width;
    const seatY = pos.y * height;

    // Position bet display 40% of the way from seat to table center
    const betX = seatX + (cx - seatX) * 0.40;
    const betY = seatY + (cy - seatY) * 0.40;

    const chipSize = Math.min(width, height) * 0.014;

    ctx.save();

    // Chip circle
    ctx.beginPath();
    ctx.arc(betX - chipSize * 1.5, betY, chipSize, 0, Math.PI * 2);
    ctx.fillStyle = '#ffab00';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Inner circle
    ctx.beginPath();
    ctx.arc(betX - chipSize * 1.5, betY, chipSize * 0.6, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // Amount text
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `bold ${Math.max(chipSize * 2, 10)}px Inter, sans-serif`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(formatChips(player.currentBet), betX, betY);

    ctx.restore();
  });
}

// ─── Active Player Indicator ──────────────────────────────────

/**
 * Draw a pulsing glow ring and timer arc around the active player's seat.
 * Uses timestamp for animation (no external state needed).
 */
export function drawActiveIndicator(ctx, width, height, currentPlayerIndex, timestamp = 0) {
  if (currentPlayerIndex < 0 || currentPlayerIndex >= SEAT_POSITIONS.length) return;

  const pos = SEAT_POSITIONS[currentPlayerIndex];
  const x = pos.x * width;
  const y = pos.y * height;
  const seatRadius = Math.min(width, height) * 0.055;
  const indicatorRadius = seatRadius + 6;

  const pulse = Math.sin(timestamp * 0.003) * 0.3 + 0.7; // 0.4 – 1.0 oscillation

  ctx.save();

  // Outer pulsing glow ring
  ctx.beginPath();
  ctx.arc(x, y, indicatorRadius, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(0, 229, 255, ${0.6 * pulse})`;
  ctx.lineWidth = 3;
  ctx.shadowColor = `rgba(0, 229, 255, ${0.5 * pulse})`;
  ctx.shadowBlur = 15 * pulse;
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Timer arc (fills clockwise over ~30 seconds)
  const timerDuration = 30000; // 30 seconds per turn
  const progress = (timestamp % timerDuration) / timerDuration;
  const startAngle = -Math.PI / 2; // 12 o'clock
  const endAngle = startAngle + (1 - progress) * Math.PI * 2;

  ctx.beginPath();
  ctx.arc(x, y, indicatorRadius + 2, startAngle, endAngle);
  ctx.strokeStyle = `rgba(0, 229, 255, ${0.3 + 0.3 * pulse})`;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.restore();
}

// ─── Last Action Labels ──────────────────────────────────────

const ACTION_COLORS = {
  fold: { bg: 'rgba(255, 82, 82, 0.25)', text: '#ff5252', label: 'FOLD' },
  check: { bg: 'rgba(0, 229, 255, 0.15)', text: '#00e5ff', label: 'CHECK' },
  call: { bg: 'rgba(0, 230, 118, 0.20)', text: '#00e676', label: 'CALL' },
  raise: { bg: 'rgba(255, 171, 0, 0.25)', text: '#ffab00', label: 'RAISE' },
};

/**
 * Draw last-action labels next to each player's seat.
 */
export function drawLastActions(ctx, width, height, players = []) {
  const seatRadius = Math.min(width, height) * 0.055;

  SEAT_POSITIONS.forEach((pos, index) => {
    const player = players[index];
    if (!player || !player.lastAction) return;

    const actionStyle = ACTION_COLORS[player.lastAction];
    if (!actionStyle) return;

    const x = pos.x * width;
    const y = pos.y * height;

    // Position label just to the side of the seat
    const isLeft = pos.x < 0.5;
    const labelX = isLeft ? x + seatRadius + 4 : x - seatRadius - 4;

    const fontSize = Math.max(seatRadius * 0.3, 8);
    const padding = fontSize * 0.5;

    ctx.save();

    ctx.textAlign = isLeft ? 'left' : 'right';
    ctx.textBaseline = 'middle';
    ctx.font = `bold ${fontSize}px Inter, sans-serif`;

    // Measure text for background pill
    const textWidth = ctx.measureText(actionStyle.label).width;
    const pillW = textWidth + padding * 2;
    const pillH = fontSize + padding;
    const pillX = isLeft ? labelX : labelX - pillW;
    const pillY = y - pillH / 2;

    // Background pill
    roundRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
    ctx.fillStyle = actionStyle.bg;
    ctx.fill();

    // Label text
    ctx.fillStyle = actionStyle.text;
    ctx.textAlign = 'center';
    ctx.fillText(actionStyle.label, pillX + pillW / 2, y);

    ctx.restore();
  });
}

// ─── Export Seat Positions for external use ────────────────────
export { SEAT_POSITIONS };

