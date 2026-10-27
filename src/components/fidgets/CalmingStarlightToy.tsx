import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Sparkles, Wind, Palette, Zap, RotateCcw } from 'lucide-react';
import { t } from '../../services/translator';
import { audioEngine, triggerHaptic, FidgetToyProps } from './FidgetAudioEngine';

type GalaxyTheme = 'andromeda' | 'solar' | 'marine' | 'nebula';

interface ThemeConfig {
  name: string;
  palette: string[];
  haloColor: string;
  dotColor: string;
}

const GALAXY_THEMES: Record<GalaxyTheme, ThemeConfig> = {
  andromeda: {
    name: 'Andromeda',
    palette: ['#38bdf8', '#818cf8', '#c084fc', '#e0e7ff'],
    haloColor: 'rgba(99, 102, 241, 0.25)',
    dotColor: 'bg-indigo-400',
  },
  solar: {
    name: 'Solar Dawn',
    palette: ['#fbbf24', '#f59e0b', '#fb7185', '#fffbeb'],
    haloColor: 'rgba(245, 158, 11, 0.25)',
    dotColor: 'bg-amber-400',
  },
  marine: {
    name: 'Deep Oceanic',
    palette: ['#34d399', '#2dd4bf', '#38bdf8', '#ecfeff'],
    haloColor: 'rgba(20, 184, 166, 0.25)',
    dotColor: 'bg-teal-400',
  },
  nebula: {
    name: 'Nebula Dream',
    palette: ['#f472b6', '#e879f9', '#a78bfa', '#fdf4ff'],
    haloColor: 'rgba(232, 121, 249, 0.25)',
    dotColor: 'bg-fuchsia-400',
  },
};

interface StarParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseRadius: number;
  color: string;
  twinklePhase: number;
  isBright: boolean;
}

export const CalmingStarlightToy: React.FC<FidgetToyProps> = ({ soundEnabled, hapticEnabled }) => {
  const [theme, setTheme] = useState<GalaxyTheme>('andromeda');
  const [breathingGuide, setBreathingGuide] = useState<boolean>(true);
  const [breathPhase, setBreathPhase] = useState<'inhale' | 'hold' | 'exhale'>('inhale');
  const [sessionSeconds, setSessionSeconds] = useState<number>(0);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<StarParticle[]>([]);
  const pointerRef = useRef<{ x: number; y: number; isDown: boolean; moved: boolean }>({
    x: 180,
    y: 160,
    isDown: false,
    moved: false,
  });

  const breathTimerRef = useRef<{ phaseTime: number; phase: 'inhale' | 'hold' | 'exhale' }>({
    phaseTime: 0,
    phase: 'inhale',
  });

  const lastChimeTimeRef = useRef<number>(0);
  const currentTheme = GALAXY_THEMES[theme];

  // Initialize star particle field
  useEffect(() => {
    const width = 360;
    const height = 320;
    const palette = currentTheme.palette;

    particlesRef.current = Array.from({ length: 120 }, (_, idx) => {
      const isBright = idx < 18;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.8,
        vy: (Math.random() - 0.5) * 0.8,
        baseRadius: isBright ? 2.5 + Math.random() * 1.5 : 1.0 + Math.random() * 1.5,
        color: palette[Math.floor(Math.random() * palette.length)],
        twinklePhase: Math.random() * Math.PI * 2,
        isBright,
      };
    });
  }, [theme]);

  // Session timer
  useEffect(() => {
    const timer = setInterval(() => {
      setSessionSeconds((p) => p + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Main animation & particle physics loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let lastTime = Date.now();

    const render = () => {
      const now = Date.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      // Update calming breathing rhythm (4s Inhale -> 4s Hold -> 4s Exhale)
      if (breathingGuide) {
        breathTimerRef.current.phaseTime += dt;
        const pt = breathTimerRef.current.phaseTime;
        let newPhase = breathTimerRef.current.phase;

        if (pt < 4.0) {
          newPhase = 'inhale';
        } else if (pt < 7.5) {
          newPhase = 'hold';
        } else if (pt < 11.5) {
          newPhase = 'exhale';
        } else {
          breathTimerRef.current.phaseTime = 0;
          newPhase = 'inhale';
        }

        if (newPhase !== breathTimerRef.current.phase) {
          breathTimerRef.current.phase = newPhase;
          setBreathPhase(newPhase);

          // Calming chime on phase change
          const freq = newPhase === 'inhale' ? 528 : newPhase === 'hold' ? 639 : 432;
          audioEngine.playChime(freq, 0.8, soundEnabled);
          triggerHaptic(22, hapticEnabled);
        }
      }

      // Soft trail background fade
      ctx.fillStyle = 'rgba(10, 15, 30, 0.28)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const pointer = pointerRef.current;
      const particles = particlesRef.current;
      const originX = canvas.width / 2;
      const originY = canvas.height / 2;

      // Render Breathing Ambient Core if enabled
      if (breathingGuide) {
        const pt = breathTimerRef.current.phaseTime;
        let breathScale = 1.0;
        if (breathTimerRef.current.phase === 'inhale') {
          breathScale = 1.0 + (pt / 4.0) * 0.45;
        } else if (breathTimerRef.current.phase === 'hold') {
          breathScale = 1.45;
        } else {
          breathScale = 1.45 - ((pt - 7.5) / 4.0) * 0.45;
        }

        const breathRadius = 75 * breathScale;
        const breathGrad = ctx.createRadialGradient(originX, originY, 10, originX, originY, breathRadius);
        breathGrad.addColorStop(0, currentTheme.haloColor);
        breathGrad.addColorStop(0.7, 'rgba(255, 255, 255, 0.04)');
        breathGrad.addColorStop(1, 'transparent');

        ctx.fillStyle = breathGrad;
        ctx.beginPath();
        ctx.arc(originX, originY, breathRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Constellation Connection Lines between close particles
      ctx.lineWidth = 0.6;
      for (let i = 0; i < particles.length; i += 2) {
        for (let j = i + 1; j < particles.length; j += 4) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 1800) {
            const alpha = (1 - Math.sqrt(distSq) / 42.4) * 0.22;
            ctx.strokeStyle = `rgba(199, 210, 254, ${alpha})`;
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }

      // Particle physics & rendering
      particles.forEach((p) => {
        // Gravitational vortex toward touch point
        if (pointer.isDown) {
          const dx = pointer.x - p.x;
          const dy = pointer.y - p.y;
          const dist = Math.hypot(dx, dy) || 1;

          if (dist < 180) {
            // Spiral orbital force
            const force = (180 - dist) * 0.0035;
            p.vx += (dx / dist) * force;
            p.vy += (dy / dist) * force;

            // Tangential spin velocity
            p.vx += (-dy / dist) * force * 1.2;
            p.vy += (dx / dist) * force * 1.2;
          }
        }

        // Velocity integration & cosmic drag
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.985;
        p.vy *= 0.985;

        // Screen boundary wrapping
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;

        // Twinkle pulse
        p.twinklePhase += 0.05;
        const twinkle = 0.7 + Math.sin(p.twinklePhase) * 0.3;

        // Draw star
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.baseRadius * twinkle, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = p.isBright ? 12 : 5;
        ctx.fill();

        // 4-Point cross spikes on foreground bright stars
        if (p.isBright) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(p.x - 6, p.y);
          ctx.lineTo(p.x + 6, p.y);
          ctx.moveTo(p.x, p.y - 6);
          ctx.lineTo(p.x, p.y + 6);
          ctx.stroke();
        }
      });

      // Pointer touch aura ripple
      if (pointer.isDown) {
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 24, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.shadowBlur = 16;
        ctx.shadowColor = '#ffffff';
        ctx.fill();
      }

      ctx.shadowBlur = 0;
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [breathingGuide, currentTheme, soundEnabled, hapticEnabled]);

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
      moved: false,
    };

    // Chime when touching starlight
    const now = Date.now();
    if (now - lastChimeTimeRef.current > 300) {
      lastChimeTimeRef.current = now;
      audioEngine.playChime(528 + Math.floor(Math.random() * 4) * 80, 0.5, soundEnabled);
      triggerHaptic(18, hapticEnabled);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!pointerRef.current.isDown) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    pointerRef.current.x = e.clientX - rect.left;
    pointerRef.current.y = e.clientY - rect.top;
    pointerRef.current.moved = true;
  };

  const handlePointerUp = () => {
    pointerRef.current.isDown = false;
  };

  // Cosmic Stardust Burst Action
  const triggerStardustBurst = () => {
    const canvas = canvasRef.current;
    const cx = canvas ? canvas.width / 2 : 180;
    const cy = canvas ? canvas.height / 2 : 160;

    particlesRef.current.forEach((p) => {
      const angle = Math.atan2(p.y - cy, p.x - cx);
      const speed = 4 + Math.random() * 6;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
    });

    audioEngine.playChime(768, 1.2, soundEnabled);
    triggerHaptic(35, hapticEnabled);
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md mx-auto select-none">
      {/* Top Controls: Galaxy Theme, Breathing Toggle & Calm Timer */}
      <div className="flex items-center justify-between w-full px-2">
        {/* Galaxy Color Palette */}
        <div className="flex items-center gap-1.5 bg-slate-900/60 p-1 rounded-2xl border border-white/10 backdrop-blur-md shadow-inner">
          <Palette className="w-3.5 h-3.5 text-slate-400 ml-1.5 shrink-0" aria-hidden="true" />
          {(['andromeda', 'solar', 'marine', 'nebula'] as GalaxyTheme[]).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => { setTheme(g); triggerHaptic(12, hapticEnabled); }}
              title={GALAXY_THEMES[g].name}
              aria-label={GALAXY_THEMES[g].name}
              className={`w-6 h-6 rounded-full transition-transform cursor-pointer ${GALAXY_THEMES[g].dotColor} ${
                theme === g ? 'ring-2 ring-white scale-110 shadow-xs' : 'opacity-40 hover:opacity-100 hover:scale-105'
              }`}
            />
          ))}
        </div>

        {/* Breathing Guide Toggle */}
        <button
          type="button"
          onClick={() => {
            setBreathingGuide((p) => !p);
            triggerHaptic(15, hapticEnabled);
          }}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-2xl text-xs font-bold border transition-all cursor-pointer backdrop-blur-md ${
            breathingGuide
              ? 'bg-sky-500/20 border-sky-400/40 text-sky-300 shadow-[0_0_10px_rgba(56,189,248,0.2)]'
              : 'bg-white/5 border-white/10 text-slate-400'
          }`}
        >
          <Wind className="w-3.5 h-3.5" />
          <span>{breathingGuide ? t('Breathing Guide') : t('Free Flow')}</span>
        </button>

        {/* Mindful Session Stopwatch */}
        <div className="text-right">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">{t('Calm Time')}</p>
          <p className="text-xs font-mono font-bold text-slate-300">{formatTime(sessionSeconds)}</p>
        </div>
      </div>

      {/* Interactive Starlight Canvas Arena */}
      <div className="relative rounded-3xl p-1 bg-gradient-to-b from-slate-950 via-slate-950 to-black border-2 border-white/10 shadow-[0_24px_48px_rgba(0,0,0,0.7),inset_0_2px_8px_rgba(0,0,0,0.9)] flex items-center justify-center overflow-hidden">
        <canvas
          ref={canvasRef}
          width={360}
          height={320}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{ touchAction: 'none' }}
          className="rounded-2xl cursor-pointer max-w-full block"
        />

        {/* Calming Breathing Guide Prompt Overlay */}
        {breathingGuide && (
          <div className="absolute top-4 inset-x-0 flex flex-col items-center pointer-events-none transition-all duration-500">
            <span className={`text-xs font-black uppercase tracking-widest px-3 py-1 rounded-full backdrop-blur-md border border-white/15 transition-all ${
              breathPhase === 'inhale'
                ? 'bg-sky-500/30 text-sky-200 border-sky-400/40 shadow-[0_0_12px_rgba(56,189,248,0.3)]'
                : breathPhase === 'hold'
                ? 'bg-amber-500/30 text-amber-200 border-amber-400/40 shadow-[0_0_12px_rgba(245,158,11,0.3)]'
                : 'bg-indigo-500/30 text-indigo-200 border-indigo-400/40 shadow-[0_0_12px_rgba(99,102,241,0.3)]'
            }`}>
              {breathPhase === 'inhale'
                ? t('Breathe in gently...')
                : breathPhase === 'hold'
                ? t('Hold peacefully...')
                : t('Breathe out slowly...')}
            </span>
          </div>
        )}

        {/* Ambient bottom instruction */}
        <div className="absolute bottom-3 text-center pointer-events-none opacity-50 text-[10px] font-bold text-slate-400">
          {t('Touch & drag to swirl cosmic starlight')}
        </div>
      </div>

      {/* Bottom Action: Stardust Disperse Wave */}
      <div className="flex items-center justify-center w-full max-w-xs px-2">
        <button
          type="button"
          onClick={triggerStardustBurst}
          className="w-full py-2.5 px-4 rounded-2xl bg-white/10 hover:bg-white/15 text-slate-200 text-xs font-bold flex items-center justify-center gap-2 border border-white/10 shadow-sm transition-all cursor-pointer active:scale-95 backdrop-blur-md"
        >
          <Sparkles className="w-4 h-4 text-sky-300 animate-pulse" />
          <span>{t('Stardust Burst Wave')}</span>
        </button>
      </div>
    </div>
  );
};
