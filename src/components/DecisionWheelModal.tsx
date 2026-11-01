import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { X, RotateCcw, Plus, Trash2 } from 'lucide-react';
import { playChime } from '../utils/audio';
import { DecisionWheelOption } from '../types';
import { t } from '../services/translator';
import { TurtleWoodenWheelSticker, DinoRexSticker, FrogMascotSticker } from './icons/JournalStickers';

function polarToXY(cx: number, cy: number, r: number, angle: number) {
  return {
    x: cx + r * Math.cos(angle),
    y: cy + r * Math.sin(angle),
  };
}

export const DecisionWheelModal: React.FC = () => {
  const {
    showDecisionWheelModal,
    setShowDecisionWheelModal,
    decisionWheelConfig,
    updateDecisionWheelConfig,
    speak,
    announce,
    activeTheme,
  } = useApp();

  const isTurtleTheme = activeTheme?.category === 'turtle' || activeTheme?.id === 'theme-turtle';
  const isDinoTheme = activeTheme?.category === 'dinosaur' || activeTheme?.id === 'theme-dino';
  const isFrogTheme = activeTheme?.category === 'frog' || activeTheme?.id === 'theme-frog';

  const [, setLangVersion] = useState(0);
  useEffect(() => {
    const handleLangChanged = () => setLangVersion((v) => v + 1);
    window.addEventListener('beeyou_lang_changed', handleLangChanged);
    return () => window.removeEventListener('beeyou_lang_changed', handleLangChanged);
  }, []);

  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [winner, setWinner] = useState<DecisionWheelOption | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [newEmoji, setNewEmoji] = useState('');
  const animRef = useRef<number | null>(null);
  const startAngleRef = useRef(0);
  const totalSpinRef = useRef(0);

  const options = decisionWheelConfig.options;
  const count = options.length;
  const cx = 130, cy = 130, r = 115;

  const spin = useCallback(() => {
    if (spinning || count < 2) return;
    setWinner(null);
    setSpinning(true);
    playChime('star');

    const extraSpins = 5 + Math.random() * 5; // 5-10 full spins
    const finalAngle = rotation + extraSpins * 360 + Math.random() * 360;
    totalSpinRef.current = finalAngle;
    startAngleRef.current = rotation;

    const duration = 3000 + Math.random() * 1500;
    const start = performance.now();

    const animate = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startAngleRef.current + (totalSpinRef.current - startAngleRef.current) * eased;
      setRotation(current);

      if (progress < 1) {
        animRef.current = requestAnimationFrame(animate);
      } else {
        setRotation(totalSpinRef.current);
        setSpinning(false);

        // Determine winner
        const normalizedAngle = ((360 - (totalSpinRef.current % 360)) + 360 + 90) % 360;
        const slice = 360 / count;
        const winnerIdx = Math.floor(normalizedAngle / slice) % count;
        const winnerOption = options[winnerIdx];
        setWinner(winnerOption);
        announce(`${t('The wheel chose!')} ${t(winnerOption.label)}`);
        playChime('complete');
      }
    };
    animRef.current = requestAnimationFrame(animate);
  }, [spinning, count, rotation, options, announce]);

  useEffect(() => {
    return () => { if (animRef.current) cancelAnimationFrame(animRef.current); };
  }, []);

  const addOption = () => {
    if (!newLabel.trim()) return;
    const colors = ['#818cf8', '#34d399', '#fb923c', '#60a5fa', '#f87171', '#a78bfa', '#fbbf24', '#6ee7b7'];
    const newOpt: DecisionWheelOption = {
      id: `opt-${Date.now()}`,
      label: newLabel.trim(),
      emoji: newEmoji.trim() || `${options.length + 1}`,
      color: colors[options.length % colors.length],
    };
    updateDecisionWheelConfig({ options: [...options, newOpt] });
    setNewLabel('');
    setNewEmoji('');
  };

  const removeOption = (id: string) => {
    if (options.length <= 2) return;
    updateDecisionWheelConfig({ options: options.filter((o) => o.id !== id) });
  };

  if (!showDecisionWheelModal) return null;

  const sliceAngle = (2 * Math.PI) / count;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('Decision Wheel')}
      className="fixed inset-0 z-[200] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200"
      onClick={() => setShowDecisionWheelModal(false)}
    >
      <div
        className="bg-white w-full max-w-lg max-h-[calc(100dvh-2.5rem)] rounded-3xl shadow-2xl border border-slate-200/80 overflow-hidden flex flex-col animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 pt-2.5 pb-3 sm:py-4 bg-white border-b border-slate-100 flex flex-col shrink-0">
          {/* Mobile Sheet Grab Handle */}
          <div className="w-10 h-1.5 rounded-full bg-slate-300 mx-auto mb-2 sm:hidden shrink-0" aria-hidden="true" />

          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-2.5 min-w-0 flex-1 pr-2">
              {isTurtleTheme && (
                <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-300 flex items-center justify-center p-1 shadow-xs shrink-0">
                  <TurtleWoodenWheelSticker className="w-full h-full object-contain" />
                </div>
              )}
              {isDinoTheme && (
                <div className="w-9 h-9 rounded-xl bg-green-100 border border-green-400 flex items-center justify-center p-1 shadow-xs shrink-0">
                  <DinoRexSticker className="w-full h-full object-contain" />
                </div>
              )}
              {isFrogTheme && (
                <div className="w-9 h-9 rounded-xl bg-lime-100 border border-lime-400 flex items-center justify-center p-1 shadow-xs shrink-0">
                  <FrogMascotSticker className="w-full h-full object-contain" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 truncate">
                  {isFrogTheme
                    ? t('Ribbit Pond Peaceful Spinner')
                    : isTurtleTheme
                    ? t('Wise Turtle Sanctuary Spinner')
                    : isDinoTheme
                      ? t('Dino Kingdom Jurassic Spinner')
                      : t('Choice Paralysis Helper')}
                </p>
                <h2 className="text-base sm:text-xl font-black text-slate-800 truncate">{t('Decision Wheel')}</h2>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setEditMode((v) => !v)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                editMode 
                  ? isFrogTheme
                    ? 'bg-lime-600 text-white border-lime-500'
                    : isDinoTheme
                    ? 'bg-green-600 text-white border-green-500'
                    : isTurtleTheme
                      ? 'bg-emerald-600 text-white border-emerald-500'
                      : 'bg-indigo-600 text-white border-indigo-500' 
                  : 'bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              {editMode ? t('Done') : t('Edit')}
            </button>
            <button
              onClick={() => setShowDecisionWheelModal(false)}
              aria-label={t('Close')}
              className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer transition-all active:scale-95 focus-visible:ring-4 focus-visible:ring-indigo-400 focus-visible:outline-none"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 min-h-0 flex flex-col items-center gap-5">
        {/* SVG Wheel */}
        <div className="relative">
          <svg
            width={260}
            height={260}
            style={{ transform: `rotate(${rotation}deg)`, transition: spinning ? 'none' : 'transform 0.3s ease' }}
          >
            {options.map((opt, i) => {
              const startA = sliceAngle * i - Math.PI / 2;
              const endA = startA + sliceAngle;
              const mid = startA + sliceAngle / 2;
              const large = count === 1 ? 1 : 0;
              const p1 = polarToXY(cx, cy, r, startA);
              const p2 = polarToXY(cx, cy, r, endA);
              const textPos = polarToXY(cx, cy, r * 0.62, mid);

              return (
                <g key={opt.id}>
                  <path
                    d={count === 1
                      ? `M ${cx} ${cy} m -${r} 0 a ${r} ${r} 0 1 1 ${r * 2} 0 a ${r} ${r} 0 1 1 -${r * 2} 0`
                      : `M ${cx} ${cy} L ${p1.x} ${p1.y} A ${r} ${r} 0 ${large} 1 ${p2.x} ${p2.y} Z`
                    }
                    fill={opt.color}
                    stroke="white"
                    strokeWidth={2}
                  />
                  <text
                    x={textPos.x}
                    y={textPos.y}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize={count > 5 ? 14 : 16}
                    fill="white"
                    fontWeight="bold"
                    style={{ pointerEvents: 'none', filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.5))' }}
                  >
                    {`${i + 1}`}
                  </text>
                </g>
              );
            })}
            {/* Center circle */}
            <circle cx={cx} cy={cy} r={20} fill="white" stroke="#e2e8f0" strokeWidth={3} />
            <circle cx={cx} cy={cy} r={8} fill="#6366f1" />
            <circle cx={cx} cy={cy} r={3} fill="white" />
          </svg>
          {/* Pointer arrow */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1">
            <div style={{ width: 0, height: 0, borderLeft: '12px solid transparent', borderRight: '12px solid transparent', borderTop: '22px solid #ef4444' }} />
          </div>
        </div>

        {/* Winner reveal */}
        {winner && !spinning && (
          <div className={`text-center px-5 py-4 rounded-3xl ${
            isFrogTheme
              ? 'bg-gradient-to-br from-lime-50 via-emerald-50 to-teal-100 border-2 border-lime-400'
              : isTurtleTheme
              ? 'bg-gradient-to-br from-emerald-50 to-teal-100 border-2 border-emerald-300'
              : isDinoTheme
                ? 'bg-gradient-to-br from-green-50 via-emerald-50 to-amber-100 border-2 border-green-400'
                : 'bg-gradient-to-br from-amber-50 to-yellow-100 border-2 border-amber-300'
          } w-full`}>
            <p className={`text-xs font-black uppercase tracking-widest ${
              isFrogTheme ? 'text-lime-800' : isTurtleTheme ? 'text-emerald-800' : isDinoTheme ? 'text-green-800' : 'text-amber-700'
            } mb-1`}>{t('The wheel chose!')}</p>
            <h3 className="text-2xl font-black text-slate-800">{t(winner.label)}</h3>
          </div>
        )}

        {/* Spin button */}
        <button
          onClick={spin}
          disabled={spinning || count < 2}
          className={`w-full py-4 rounded-3xl ${
            isFrogTheme
              ? 'bg-gradient-to-r from-lime-600 via-emerald-600 to-teal-600 shadow-lime-300/50'
              : isTurtleTheme
              ? 'bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 shadow-emerald-300/50'
              : isDinoTheme
                ? 'bg-gradient-to-r from-green-600 via-emerald-600 to-amber-600 shadow-green-300/50'
                : 'bg-gradient-to-r from-indigo-500 to-purple-600 shadow-indigo-300/50'
          } text-white font-black text-xl shadow-lg disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer active:scale-95 transition-all flex items-center justify-center gap-2`}
        >
          <RotateCcw className={`w-6 h-6 ${spinning ? 'animate-spin' : ''}`} />
          <span>{spinning ? t('Spinning...') : t('Spin the Wheel!')}</span>
        </button>

        {/* Reset winner */}
        {winner && !spinning && (
          <button
            onClick={() => { setWinner(null); setRotation(0); }}
            className="flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-slate-700 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t('Spin again')}</span>
          </button>
        )}

        {/* Edit mode */}
        {editMode && (
          <div className="w-full space-y-3">
            <p className="text-xs font-black uppercase tracking-widest text-slate-500">{t('Edit Options')}</p>
            {options.map((opt, i) => (
              <div key={opt.id} className="flex items-center gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-200">
                <span className={`w-7 h-7 rounded-full ${
                  isFrogTheme
                    ? 'bg-lime-100 text-lime-800'
                    : isDinoTheme
                    ? 'bg-green-100 text-green-800'
                    : isTurtleTheme
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-indigo-100 text-indigo-800'
                } font-bold text-xs flex items-center justify-center shrink-0`}>
                  {`${i + 1}`}
                </span>
                <span className="flex-1 font-bold text-sm text-slate-700">{t(opt.label)}</span>
                <button
                  onClick={() => removeOption(opt.id)}
                  disabled={options.length <= 2}
                  className="text-slate-400 hover:text-red-500 disabled:opacity-30 cursor-pointer transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            <div className="flex gap-2">
              <input
                type="text"
                value={newEmoji}
                onChange={(e) => setNewEmoji(e.target.value)}
                className="w-14 text-center border border-slate-300 rounded-xl px-2 py-2 text-sm font-bold"
                placeholder="#"
              />
              <input
                type="text"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder={t('Add option...')}
                className="flex-1 border border-slate-300 rounded-xl px-3 py-2 text-sm font-medium"
                onKeyDown={(e) => e.key === 'Enter' && addOption()}
              />
              <button
                type="button"
                aria-label={t('Add option to decision wheel')}
                onClick={addOption}
                className={`px-3.5 py-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl ${
                  isFrogTheme
                    ? 'bg-lime-600 hover:bg-lime-700 focus-visible:ring-lime-400'
                    : isDinoTheme
                    ? 'bg-green-600 hover:bg-green-700 focus-visible:ring-green-400'
                    : isTurtleTheme
                      ? 'bg-emerald-600 hover:bg-emerald-700 focus-visible:ring-emerald-400'
                      : 'bg-indigo-600 hover:bg-indigo-700 focus-visible:ring-indigo-400'
                } text-white cursor-pointer transition-all focus-visible:ring-4 focus-visible:outline-none`}
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
        </div>
      </div>
    </div>
  );
};
