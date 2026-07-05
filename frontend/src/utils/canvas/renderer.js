/**
 * Canvas Renderer — Core Animation Loop
 *
 * Manages the requestAnimationFrame loop and HiDPI canvas scaling.
 * Designed to be framework-agnostic — can be swapped to WebGL/PixiJS later.
 */

/** @type {Map<number, boolean>} Active animation frame IDs */
const activeLoops = new Map();

/**
 * Initialize a canvas for HiDPI rendering.
 * Scales the canvas by devicePixelRatio for crisp rendering on Retina/4K displays,
 * while keeping the CSS size unchanged.
 *
 * @param {HTMLCanvasElement} canvas
 * @param {number} width - Desired CSS width
 * @param {number} height - Desired CSS height
 */
export function initCanvasHiDPI(canvas, width, height) {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;

  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);

  return ctx;
}

/**
 * Start a render loop on a canvas.
 *
 * @param {HTMLCanvasElement} canvas
 * @param {(ctx: CanvasRenderingContext2D, width: number, height: number, deltaTime: number) => void} drawFn
 *   The draw function called each frame. Receives the 2D context,
 *   CSS dimensions, and time since last frame in seconds.
 * @returns {{ stop: () => void }} Controller to stop the loop
 */
export function startRenderLoop(canvas, drawFn) {
  const ctx = canvas.getContext('2d');
  let lastTime = performance.now();
  let animFrameId = 0;
  let running = true;

  function frame(currentTime) {
    if (!running) return;

    const deltaTime = (currentTime - lastTime) / 1000; // Convert to seconds
    lastTime = currentTime;

    // CSS dimensions (not pixel dimensions)
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    // Clear the entire canvas
    ctx.clearRect(0, 0, width, height);

    // Call the draw function
    drawFn(ctx, width, height, deltaTime);

    animFrameId = requestAnimationFrame(frame);
    activeLoops.set(animFrameId, true);
  }

  animFrameId = requestAnimationFrame(frame);
  activeLoops.set(animFrameId, true);

  return {
    stop: () => {
      running = false;
      cancelAnimationFrame(animFrameId);
      activeLoops.delete(animFrameId);
    },
  };
}

/**
 * Stop all active render loops.
 * Useful for cleanup during hot module replacement.
 */
export function stopAllLoops() {
  for (const [id] of activeLoops) {
    cancelAnimationFrame(id);
  }
  activeLoops.clear();
}
