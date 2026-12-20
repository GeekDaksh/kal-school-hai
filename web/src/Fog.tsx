import { useEffect, useRef } from "react";

// Live background: slow winter fog drifting across a dusk sky (fog is why schools close).
// Drawn at quarter size (soft by nature, cheap), ~24 fps, paused when off-screen or the tab
// is hidden, and a single still frame for people who prefer reduced motion.
export default function Fog() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = ref.current!;
    const x = c.getContext("2d")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const banks = Array.from({ length: 9 }, (_, i) => ({
      y: 0.15 + (i % 5) * 0.18 + Math.random() * 0.08,
      x: Math.random(),
      r: 0.35 + Math.random() * 0.35,
      v: (0.004 + Math.random() * 0.006) * (i % 2 ? 1 : -1),
      a: 0.06 + Math.random() * 0.07,
    }));
    let W = 0, H = 0, raf = 0, last = 0, visible = true;

    const size = () => {
      const r = c.getBoundingClientRect();
      W = c.width = Math.max(1, Math.round(r.width / 4));
      H = c.height = Math.max(1, Math.round(r.height / 4));
    };
    const draw = (t: number) => {
      x.clearRect(0, 0, W, H);
      for (const b of banks) {
        const cx = (((b.x + (t / 1000) * b.v) % 1.4) + 1.4) % 1.4 - 0.2;
        const g = x.createRadialGradient(cx * W, b.y * H, 0, cx * W, b.y * H, b.r * W);
        g.addColorStop(0, `rgba(214,222,235,${b.a})`);
        g.addColorStop(1, "rgba(214,222,235,0)");
        x.fillStyle = g;
        x.fillRect(0, 0, W, H);
      }
    };
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || document.hidden || t - last < 42) return;
      last = t;
      draw(t);
    };

    size();
    draw(0);
    const ro = new ResizeObserver(() => { size(); draw(last); });
    ro.observe(c);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(c);
    if (!still) raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, []);

  return <canvas ref={ref} className="fog" aria-hidden="true" />;
}
