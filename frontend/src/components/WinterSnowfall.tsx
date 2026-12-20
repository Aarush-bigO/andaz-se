"use client";

import { useEffect, useRef } from "react";

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  vy: number;
  vx: number;
  swayAmp: number;
  swaySpeed: number;
  phase: number;
  rot: number;
  rotSpeed: number;
  alpha: number;
  crystalline: boolean;
}

function drawSnowflakeArm(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -r);
  // Small crystalline chevron branches near the outer tip
  const b1 = -r * 0.55;
  const b2 = -r * 0.78;
  const w1 = r * 0.24;
  const w2 = r * 0.16;
  ctx.moveTo(-w1, b1 + w1 * 0.65);
  ctx.lineTo(0, b1);
  ctx.lineTo(w1, b1 + w1 * 0.65);
  ctx.moveTo(-w2, b2 + w2 * 0.65);
  ctx.lineTo(0, b2);
  ctx.lineTo(w2, b2 + w2 * 0.65);
  ctx.stroke();
}

export function WinterSnowfall() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let w = 0;
    let h = 0;
    let flakes: Snowflake[] = [];
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    function createFlake(randomY: boolean, idx: number): Snowflake {
      const crystalline = idx % 3 === 0;
      const depth = Math.random();
      return {
        x: Math.random() * Math.max(w, 1),
        y: randomY ? Math.random() * Math.max(h, 1) : -14 - Math.random() * 28,
        radius: crystalline ? 4.8 + depth * 4.2 : 1.5 + depth * 1.9,
        vy: 22 + depth * 36,
        vx: (Math.random() - 0.5) * 10,
        swayAmp: 8 + Math.random() * 14,
        swaySpeed: 0.55 + Math.random() * 0.85,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.55,
        alpha: crystalline ? 0.28 + depth * 0.34 : 0.24 + depth * 0.44,
        crystalline,
      };
    }

    function resize() {
      if (!canvas || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = Math.min(95, Math.max(45, Math.round((w * h) / 18000)));
      if (flakes.length === 0) {
        flakes = Array.from({ length: targetCount }, (_, i) => createFlake(true, i));
      } else if (flakes.length < targetCount) {
        while (flakes.length < targetCount) flakes.push(createFlake(true, flakes.length));
      } else if (flakes.length > targetCount) {
        flakes.length = targetCount;
      }
    }

    function render(now: number) {
      if (!ctx) return;
      if (document.hidden) {
        rafId = 0;
        return;
      }
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      if (!prefersReducedMotion) {
        elapsed += dt;
      }

      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        if (!prefersReducedMotion) {
          f.y += f.vy * dt;
          f.x += (f.vx + Math.sin(elapsed * f.swaySpeed + f.phase) * f.swayAmp) * dt;
          f.rot += f.rotSpeed * dt;
        }

        if (f.y > h + 16) {
          flakes[i] = createFlake(false, i);
          continue;
        }
        if (f.x < -16) f.x = w + 16;
        else if (f.x > w + 16) f.x = -16;

        if (f.crystalline) {
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(f.rot);
          ctx.strokeStyle = `rgba(232, 242, 255, ${f.alpha.toFixed(2)})`;
          ctx.lineWidth = 1.05;
          ctx.lineCap = "round";
          for (let arm = 0; arm < 6; arm++) {
            drawSnowflakeArm(ctx, f.radius);
            ctx.rotate(Math.PI / 3);
          }
          ctx.restore();
        } else {
          ctx.fillStyle = `rgba(242, 247, 255, ${f.alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(render);
      }
    }

    function handleVisibility() {
      if (!document.hidden && !rafId && !prefersReducedMotion) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(render);
      }
    }

    resize();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", handleVisibility);
    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  return <canvas ref={canvasRef} className="winter-snow-canvas" aria-hidden="true" />;
}
