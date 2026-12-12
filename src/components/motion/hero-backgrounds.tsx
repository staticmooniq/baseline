"use client";

import React, { useEffect, useRef } from "react";

interface OhlcBar {
  open: number;
  high: number;
  low: number;
  close: number;
  vol: number;
}

function cssVarToRgb(varName: string, fallback: string): string {
  if (typeof window === "undefined") return fallback;
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue(varName)
    .trim();
  if (raw.startsWith("#") && (raw.length === 7 || raw.length === 4)) {
    const hex =
      raw.length === 4
        ? `#${raw[1]}${raw[1]}${raw[2]}${raw[2]}${raw[3]}${raw[3]}`
        : raw;
    const n = parseInt(hex.slice(1), 16);
    return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
  }
  return fallback;
}

/**
 * Keeps center hero typography crisp by dimming bars that cross directly behind the headline.
 */
function centerAtten(x: number, y: number, w: number, h: number): number {
  const dx = (x - w * 0.5) / (w * 0.34);
  const dy = (y - h * 0.46) / (h * 0.28);
  const d2 = dx * dx + dy * dy;
  return 0.26 + 0.74 * (1 - Math.exp(-d2 * 1.15));
}

function nextRandomDelta(regime: number): number {
  const u1 = Math.random();
  const u2 = Math.random();
  // Mix steady ticks with occasional larger impulse jumps & deep wick swings
  const gaussian = Math.sqrt(-2 * Math.log(Math.max(1e-6, u1))) * Math.cos(Math.PI * 2 * u2);
  const tailBoost = Math.random() < 0.14 ? (Math.random() < 0.5 ? -1 : 1) * (10 + Math.random() * 16) : 0;
  return gaussian * 7.5 + regime * 3.2 + tailBoost;
}

export function HeroCandlesBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    let raf = 0;
    let last = performance.now();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const pointer = { x: -9999, y: -9999, sx: -9999, sy: -9999, active: false };

    const visibleCols = 44;
    // Extra buffer candles on left + right so entering/exiting edges never pop
    const totalBars = visibleCols + 4;
    const bars: OhlcBar[] = [];
    let seedPrice = 2910;
    let seedRegime = 0;
    for (let i = 0; i < totalBars; i++) {
      if (i % 5 === 0) seedRegime = (Math.random() - 0.48) * 1.6;
      const open = seedPrice;
      const delta = nextRandomDelta(seedRegime);
      const close = Math.max(2760, Math.min(3140, open + delta));
      const wickUp = 3 + Math.random() * 14 + (Math.random() < 0.2 ? Math.random() * 12 : 0);
      const wickDown = 3 + Math.random() * 14 + (Math.random() < 0.2 ? Math.random() * 12 : 0);
      bars.push({
        open,
        high: Math.max(open, close) + wickUp,
        low: Math.min(open, close) - wickDown,
        close,
        vol: 0.18 + Math.random() * 0.78,
      });
      seedPrice = close;
    }

    let slideFrac = 0;
    const scrollRate = 0.26; // candles per second (~3.8s per bar)
    let tickTimer = 0;
    let regimeTimer = 0;
    let regime = seedRegime;
    let targetClose = bars[bars.length - 1]!.close;
    let targetHigh = bars[bars.length - 1]!.high;
    let targetLow = bars[bars.length - 1]!.low;

    let smoothMinP = 2820;
    let smoothMaxP = 3040;
    let smoothLiveY = -1;

    const resize = () => {
      canvas.width = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      canvas.height = Math.max(1, Math.floor(canvas.clientHeight * dpr));
    };
    resize();
    window.addEventListener("resize", resize);

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const nx = (e.clientX - rect.left) * dpr;
      const ny = (e.clientY - rect.top) * dpr;
      pointer.x = nx;
      pointer.y = ny;
      if (!pointer.active) {
        pointer.sx = nx;
        pointer.sy = ny;
      }
      pointer.active =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;

      if (pointer.active) {
        const pEase = 1 - Math.exp(-dt * 9);
        pointer.sx += (pointer.x - pointer.sx) * pEase;
        pointer.sy += (pointer.y - pointer.sy) * pEase;
      }

      if (!reducedMotion) {
        slideFrac += dt * scrollRate;
        tickTimer += dt;
        regimeTimer += dt;

        if (regimeTimer > 6 + Math.random() * 5) {
          regimeTimer = 0;
          regime = (Math.random() - 0.48) * 1.9;
        }

        // Randomized live ticks with varied surges, pullbacks, and deep liquidity sweeps
        if (tickTimer > 0.22 + Math.random() * 0.25) {
          tickTimer = 0;
          const active = bars[bars.length - 1]!;
          const jumpRoll = Math.random();
          let impulse = (Math.random() - 0.485) * 9 + regime * 2.4;
          if (jumpRoll < 0.12) {
            // Sudden breakout jump or sharp pullback
            impulse += (Math.random() < 0.5 ? -1 : 1) * (10 + Math.random() * 16);
          }
          // Mean reversion pull softly keeps price within visual frame
          if (active.close > 3090) impulse -= 6;
          if (active.close < 2800) impulse += 6;

          targetClose = Math.max(2750, Math.min(3150, active.close + impulse));
          targetHigh = Math.max(targetHigh, targetClose + (Math.random() < 0.22 ? Math.random() * 9 : 0));
          targetLow = Math.min(targetLow, targetClose - (Math.random() < 0.22 ? Math.random() * 9 : 0));
        }

        const active = bars[bars.length - 1]!;
        const priceEase = 1 - Math.exp(-dt * 5.2);
        active.close += (targetClose - active.close) * priceEase;
        active.high += (Math.max(targetHigh, active.close, active.open) - active.high) * priceEase;
        active.low += (Math.min(targetLow, active.close, active.open) - active.low) * priceEase;
        active.vol = Math.min(1, active.vol + dt * 0.14);

        // Seamless continuous conveyor shift (zero horizontal snap!)
        while (slideFrac >= 1) {
          slideFrac -= 1;
          bars.shift();
          const prevClose = bars[bars.length - 1]!.close;
          const open = prevClose;
          bars.push({
            open,
            high: open + 1.2,
            low: open - 1.2,
            close: open,
            vol: 0.14 + Math.random() * 0.12,
          });
          targetClose = open + nextRandomDelta(regime) * 0.45;
          targetHigh = Math.max(open, targetClose);
          targetLow = Math.min(open, targetClose);
        }
      }

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const rgb = cssVarToRgb("--accent-primary", "45, 212, 168");
      const gainRgb = cssVarToRgb("--gain", "46, 204, 143");
      const lossRgb = cssVarToRgb("--loss", "229, 83, 83");

      // Compute raw price bounds of visible window and smoothly damp them
      let rawMin = Infinity;
      let rawMax = -Infinity;
      for (const b of bars) {
        if (b.low < rawMin) rawMin = b.low;
        if (b.high > rawMax) rawMax = b.high;
      }
      const pad = Math.max(18, (rawMax - rawMin) * 0.18);
      const scaleEase = 1 - Math.exp(-dt * 2.2);
      smoothMinP += (rawMin - pad - smoothMinP) * scaleEase;
      smoothMaxP += (rawMax + pad - smoothMaxP) * scaleEase;

      const chartTop = h * 0.56;
      const chartBot = h * 0.91;
      const toY = (price: number) =>
        chartBot - ((price - smoothMinP) / Math.max(1, smoothMaxP - smoothMinP)) * (chartBot - chartTop);

      const colW = w / visibleCols;
      const bodyW = Math.max(4.5 * dpr, colW * 0.52);

      // Subtle horizontal market price gridlines
      ctx.strokeStyle = `rgba(${rgb}, 0.055)`;
      ctx.lineWidth = 1 * dpr;
      for (let g = 0; g < 4; g++) {
        const gy = chartTop + (g / 3) * (chartBot - chartTop);
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      let hoveredX: number | null = null;
      // Offset so latest candle sits ~1.5 columns inside the right margin
      const rightAnchorIdx = bars.length - 1;
      const anchorX = w - colW * 2.2;

      for (let i = 0; i < bars.length; i++) {
        const b = bars[i]!;
        const cx = anchorX - (rightAnchorIdx - i + slideFrac) * colW;
        if (cx < -colW || cx > w + colW) continue;

        const yOpen = toY(b.open);
        const yClose = toY(b.close);
        const yHigh = toY(b.high);
        const yLow = toY(b.low);
        const bull = b.close >= b.open;
        const isLatest = i === bars.length - 1;

        const prox = pointer.active ? Math.max(0, 1 - Math.abs(cx - pointer.sx) / (110 * dpr)) : 0;
        const atten = centerAtten(cx, (yOpen + yClose) * 0.5, w, h);

        if (pointer.active && Math.abs(cx - pointer.sx) < colW * 0.5) {
          hoveredX = cx;
        }

        const colorRgb = bull ? gainRgb : lossRgb;
        const alpha = (isLatest ? 0.65 : 0.25 + prox * 0.34) * atten;

        // Subtle volume bar anchored to bottom floor
        const volH = b.vol * h * 0.075;
        ctx.fillStyle = `rgba(${colorRgb}, ${alpha * 0.34})`;
        ctx.fillRect(cx - bodyW * 0.5, h - volH, bodyW, volH);

        // Crisp wick (only above & below the body so it never cuts through the candle)
        const top = Math.min(yOpen, yClose);
        const bh = Math.max(2.5 * dpr, Math.abs(yClose - yOpen));
        const bottom = top + bh;

        ctx.strokeStyle = `rgba(${colorRgb}, ${Math.min(0.85, alpha + 0.14)})`;
        ctx.lineWidth = Math.max(1, 1.35 * dpr);
        ctx.beginPath();
        if (yHigh < top) {
          ctx.moveTo(cx, yHigh);
          ctx.lineTo(cx, top);
        }
        if (yLow > bottom) {
          ctx.moveTo(cx, bottom);
          ctx.lineTo(cx, yLow);
        }
        ctx.stroke();

        // Solid opaque candle body (blended onto dark canvas base so grid/lines don't bleed through)
        const bodyAlpha = Math.min(0.82, Math.max(0.32, alpha + 0.12));
        ctx.fillStyle = "#0c0e11";
        ctx.beginPath();
        ctx.roundRect(cx - bodyW * 0.5, top, bodyW, bh, 1.5 * dpr);
        ctx.fill();

        ctx.fillStyle = `rgba(${colorRgb}, ${bodyAlpha})`;
        ctx.beginPath();
        ctx.roundRect(cx - bodyW * 0.5, top, bodyW, bh, 1.5 * dpr);
        ctx.fill();
      }

      // Smoothly damped live price line + right tag matching active candle color
      const active = bars[bars.length - 1]!;
      const activeBull = active.close >= active.open;
      const activeColorRgb = activeBull ? gainRgb : lossRgb;
      const rawLiveY = toY(active.close);
      if (smoothLiveY < 0) smoothLiveY = rawLiveY;
      smoothLiveY += (rawLiveY - smoothLiveY) * (1 - Math.exp(-dt * 8));

      ctx.save();
      ctx.setLineDash([4 * dpr, 5 * dpr]);
      ctx.strokeStyle = `rgba(${activeColorRgb}, 0.42)`;
      ctx.lineWidth = 1 * dpr;
      ctx.beginPath();
      ctx.moveTo(0, smoothLiveY);
      ctx.lineTo(w, smoothLiveY);
      ctx.stroke();
      ctx.restore();

      const tagW = 66 * dpr;
      const tagH = 18 * dpr;
      ctx.fillStyle = `rgba(${activeColorRgb}, 0.88)`;
      ctx.beginPath();
      ctx.roundRect(w - tagW - 10 * dpr, smoothLiveY - tagH * 0.5, tagW, tagH, 4 * dpr);
      ctx.fill();
      ctx.fillStyle = activeBull ? "#0b0c0e" : "#ffffff";
      ctx.font = `600 ${10 * dpr}px monospace`;
      ctx.fillText(active.close.toFixed(1), w - tagW - 3 * dpr, smoothLiveY + 3.5 * dpr);

      if (hoveredX !== null) {
        ctx.save();
        ctx.setLineDash([3 * dpr, 4 * dpr]);
        ctx.strokeStyle = `rgba(${rgb}, 0.24)`;
        ctx.lineWidth = 1 * dpr;
        ctx.beginPath();
        ctx.moveTo(hoveredX, chartTop - 16 * dpr);
        ctx.lineTo(hoveredX, h);
        ctx.stroke();
        ctx.restore();
      }
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return <canvas ref={canvasRef} className="h-full w-full" aria-hidden="true" />;
}
