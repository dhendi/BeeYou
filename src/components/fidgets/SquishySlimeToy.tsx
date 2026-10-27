import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Sparkles, Palette, RotateCcw, Volume2 } from 'lucide-react';
import { t } from '../../services/translator';
import { audioEngine, triggerHaptic, FidgetToyProps } from './FidgetAudioEngine';

type SlimeRecipe = 'cosmic' | 'matcha' | 'peach' | 'ocean';

interface RecipeConfig {
  name: string;
  gradient: [string, string, string];
  glow: string;
  specular: string;
  glitterColor: string;
  dotColor: string;
}

const RECIPES: Record<SlimeRecipe, RecipeConfig> = {
  cosmic: {
    name: 'Cosmic Nebula',
    gradient: ['#f472b6', '#c084fc', '#6366f1'],
    glow: 'rgba(192, 132, 252, 0.45)',
    specular: 'rgba(255, 255, 255, 0.65)',
    glitterColor: '#e0e7ff',
    dotColor: 'bg-purple-400',
  },
  matcha: {
    name: 'Matcha Gel',
    gradient: ['#a7f3d0', '#34d399', '#059669'],
    glow: 'rgba(52, 211, 153, 0.45)',
    specular: 'rgba(255, 255, 255, 0.65)',
    glitterColor: '#fef08a',
    dotColor: 'bg-emerald-400',
  },
  peach: {
    name: 'Sunset Peach',
    gradient: ['#fed7aa', '#fb923c', '#f43f5e'],
    glow: 'rgba(251, 146, 60, 0.45)',
    specular: 'rgba(255, 255, 255, 0.65)',
    glitterColor: '#fef3c7',
    dotColor: 'bg-amber-400',
  },
  ocean: {
    name: 'Ocean Jelly',
    gradient: ['#bae6fd', '#38bdf8', '#2563eb'],
    glow: 'rgba(56, 189, 248, 0.45)',
    specular: 'rgba(255, 255, 255, 0.65)',
    glitterColor: '#cffafe',
    dotColor: 'bg-sky-400',
  },
};

const NUM_NODES = 24;
const BASE_RADIUS = 88;

interface SlimeNode {
  baseAngle: number;
  r: number;
  vr: number;
}

interface GlitterParticle {
  angle: number;
  distRatio: number;
  size: number;
  alpha: number;
}

export const SquishySlimeToy: React.FC<FidgetToyProps> = ({ soundEnabled, hapticEnabled }) => {
  const [recipe, setRecipe] = useState<SlimeRecipe>('cosmic');
  const [squishCount, setSquishCount] = useState<number>(0);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef<{ x: number; y: number; isDown: boolean; startX: number; startY: number }>({
    x: 0,
    y: 0,
    isDown: false,
    startX: 0,
    startY: 0,
  });

  const centerRef = useRef<{ x: number; y: number; vx: number; vy: number }>({
    x: 180,
    y: 160,
    vx: 0,
    vy: 0,
  });

  // Soft-body perimeter nodes
  const nodesRef = useRef<SlimeNode[]>(
    Array.from({ length: NUM_NODES }, (_, i) => ({
      baseAngle: (i * 2 * Math.PI) / NUM_NODES,
      r: BASE_RADIUS,
      vr: 0,
    }))
  );

  // Floating internal glitter particles
  const glitterRef = useRef<GlitterParticle[]>(
    Array.from({ length: 22 }, () => ({
      angle: Math.random() * Math.PI * 2,
      distRatio: 0.15 + Math.random() * 0.65,
      size: 1.5 + Math.random() * 2.5,
      alpha: 0.4 + Math.random() * 0.5,
    }))
  );

  const currentRecipe = RECIPES[recipe];

  // Soft-body physics simulation & rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    const originX = canvas.width / 2;
    const originY = canvas.height / 2;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const center = centerRef.current;
      const pointer = pointerRef.current;
      const nodes = nodesRef.current;

      // Elastic return to center
      if (pointer.isDown) {
        // Drag center toward pointer with damping
        const dx = pointer.x - center.x;
        const dy = pointer.y - center.y;
        center.vx += dx * 0.08;
        center.vy += dy * 0.08;
      } else {
        const dx = originX - center.x;
        const dy = originY - center.y;
        center.vx += dx * 0.06;
        center.vy += dy * 0.06;
      }

      center.vx *= 0.82;
      center.vy *= 0.82;
      center.x += center.vx;
      center.y += center.vy;

      // Soft-body perimeter nodes simulation
      for (let i = 0; i < NUM_NODES; i++) {
        const node = nodes[i];
        const prev = nodes[(i - 1 + NUM_NODES) % NUM_NODES];
        const next = nodes[(i + 1) % NUM_NODES];

        // Restoring spring force toward BASE_RADIUS
        let force = (BASE_RADIUS - node.r) * 0.12;

        // Neighbor tension smoothing
        force += (prev.r - node.r) * 0.08;
        force += (next.r - node.r) * 0.08;

        // Pointer compression / squish indentation
        if (pointer.isDown) {
          const nodeAngle = node.baseAngle;
          const nodeWorldX = center.x + Math.cos(nodeAngle) * node.r;
          const nodeWorldY = center.y + Math.sin(nodeAngle) * node.r;

          const pDist = Math.hypot(pointer.x - nodeWorldX, pointer.y - nodeWorldY);
          if (pDist < 60) {
            // Compress node inward under pointer
            const compress = (60 - pDist) * 0.35;
            force -= compress;

            // Lateral bulge (Poisson expansion on perpendicular nodes)
            const perpIdx1 = (i + Math.floor(NUM_NODES / 4)) % NUM_NODES;
            const perpIdx2 = (i - Math.floor(NUM_NODES / 4) + NUM_NODES) % NUM_NODES;
            nodes[perpIdx1].vr += compress * 0.12;
            nodes[perpIdx2].vr += compress * 0.12;
          }
        }

        node.vr = (node.vr + force) * 0.86; // damping
        node.r += node.vr;
      }

      // Compute world coordinates for perimeter nodes
      const points = nodes.map((node) => ({
        x: center.x + Math.cos(node.baseAngle) * node.r,
        y: center.y + Math.sin(node.baseAngle) * node.r,
      }));

      // Render smooth closed Bezier blob curve
      ctx.save();
      ctx.beginPath();
      const firstMidX = (points[0].x + points[NUM_NODES - 1].x) / 2;
      const firstMidY = (points[0].y + points[NUM_NODES - 1].y) / 2;
      ctx.moveTo(firstMidX, firstMidY);

      for (let i = 0; i < NUM_NODES; i++) {
        const curr = points[i];
        const next = points[(i + 1) % NUM_NODES];
        const midX = (curr.x + next.x) / 2;
        const midY = (curr.y + next.y) / 2;
        ctx.quadraticCurveTo(curr.x, curr.y, midX, midY);
      }
      ctx.closePath();

      // Translucent Subsurface Gradient Fill
      const grad = ctx.createRadialGradient(
        center.x - 22,
        center.y - 25,
        15,
        center.x,
        center.y,
        BASE_RADIUS + 25
      );
      grad.addColorStop(0, currentRecipe.gradient[0]);
      grad.addColorStop(0.5, currentRecipe.gradient[1]);
      grad.addColorStop(1, currentRecipe.gradient[2]);

      ctx.fillStyle = grad;
      ctx.shadowColor = currentRecipe.glow;
      ctx.shadowBlur = 24;
      ctx.fill();

      // Rim glow stroke
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.stroke();

      // Internal Floating Glitter Particles
      ctx.shadowBlur = 0;
      glitterRef.current.forEach((g) => {
        const gx = center.x + Math.cos(g.angle) * (BASE_RADIUS * g.distRatio);
        const gy = center.y + Math.sin(g.angle) * (BASE_RADIUS * g.distRatio);

        ctx.fillStyle = currentRecipe.glitterColor;
        ctx.globalAlpha = g.alpha;
        ctx.beginPath();
        ctx.arc(gx, gy, g.size, 0, Math.PI * 2);
        ctx.fill();

        // Slow orbital drift
        g.angle += 0.005;
      });
      ctx.globalAlpha = 1.0;

      // Primary High-Gloss Specular Highlight Curve
      ctx.beginPath();
      const specX = center.x - 28;
      const specY = center.y - 32;
      ctx.ellipse(specX, specY, 26, 12, -Math.PI / 4, 0, Math.PI * 2);
      ctx.fillStyle = currentRecipe.specular;
      ctx.fill();

      // Secondary Bounce Light Glint
      ctx.beginPath();
      ctx.ellipse(center.x + 30, center.y + 35, 14, 6, Math.PI / 5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.fill();

      ctx.restore();

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [currentRecipe]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    pointerRef.current = {
      x: px,
      y: py,
      isDown: true,
      startX: px,
      startY: py,
    };

    // Apply an initial impulsive dent on closest nodes
    const center = centerRef.current;
    const hitAngle = Math.atan2(py - center.y, px - center.x);
    nodesRef.current.forEach((node) => {
      let diff = Math.abs(node.baseAngle - hitAngle);
      if (diff > Math.PI) diff = 2 * Math.PI - diff;
      if (diff < Math.PI / 3) {
        node.vr -= 22 * Math.cos(diff * 1.5);
      }
    });

    setSquishCount((p) => p + 1);
    audioEngine.playSquish(1.0 + (Math.random() * 0.3 - 0.15), soundEnabled);
    triggerHaptic(26, hapticEnabled);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!pointerRef.current.isDown) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    pointerRef.current.x = e.clientX - rect.left;
    pointerRef.current.y = e.clientY - rect.top;
  };

  const handlePointerUp = () => {
    if (!pointerRef.current.isDown) return;
    pointerRef.current.isDown = false;

    // Satisfying snap-back wobble impulse
    nodesRef.current.forEach((node) => {
      node.vr += (Math.random() * 12 - 6);
    });

    audioEngine.playSquish(0.88, soundEnabled);
    triggerHaptic(32, hapticEnabled);
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md mx-auto select-none">
      {/* Recipe Picker & Stats Bar */}
      <div className="flex items-center justify-between w-full px-2">
        <div className="flex items-center gap-1.5 bg-slate-900/60 p-1 rounded-2xl border border-white/10 backdrop-blur-md shadow-inner">
          <Palette className="w-3.5 h-3.5 text-slate-400 ml-1.5 shrink-0" aria-hidden="true" />
          {(['cosmic', 'matcha', 'peach', 'ocean'] as SlimeRecipe[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => { setRecipe(r); triggerHaptic(14, hapticEnabled); }}
              title={RECIPES[r].name}
              aria-label={RECIPES[r].name}
              className={`w-6 h-6 rounded-full transition-transform cursor-pointer ${RECIPES[r].dotColor} ${
                recipe === r ? 'ring-2 ring-white scale-110 shadow-xs' : 'opacity-40 hover:opacity-100 hover:scale-105'
              }`}
            />
          ))}
        </div>

        <div className="text-right">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
            {t('Squish Tally')}
          </p>
          <p className="text-xs font-black text-slate-200 flex items-center gap-1.5">
            <span className="text-pink-400 text-sm">{squishCount}</span>
            <span className="text-slate-500">{t('squishes')}</span>
          </p>
        </div>
      </div>

      {/* Interactive Elastic Gel Canvas */}
      <div className="relative rounded-3xl p-1 bg-gradient-to-b from-slate-900/80 via-slate-950/90 to-black/95 border-2 border-white/10 shadow-[0_20px_40px_rgba(0,0,0,0.6),inset_0_2px_8px_rgba(0,0,0,0.8)] flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={360}
          height={320}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{ touchAction: 'none' }}
          className="rounded-2xl cursor-grab active:cursor-grabbing max-w-full block"
        />

        {/* Ambient instruction hint */}
        <div className="absolute bottom-3 text-center pointer-events-none opacity-50 text-[10px] font-bold text-slate-400">
          {t('Poke, drag & knead the stress slime')}
        </div>
      </div>
    </div>
  );
};
