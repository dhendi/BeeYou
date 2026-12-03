import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import {
  ArrowLeft,
  Paintbrush,
  PenLine,
  PaintBucket,
  Eraser,
  Stamp,
  RotateCcw,
  RotateCw,
  Trash2,
  Download,
  Check,
  Heart,
  Star,
  Sun,
  Cloud,
  Flower2,
  CircleDot,
  Palette,
  Droplets,
  Sliders,
  Minus,
  Plus,
  X,
  Clock,
} from 'lucide-react';
import { t } from '../services/translator';
import { ArtCraftsSticker } from './icons/JournalStickers';
import { playChime } from '../utils/audio';
import { triggerHaptic } from '../services/haptics';
import { useModalBackHandler } from '../services/modalBackHandler';
import {
  useStimTimeLimit,
  StimCountdownBadge,
  CaregiverStimWheelModal,
  StimBreakFinishedOverlay,
} from './common/StimTimeLimitBar';

export type PaintToolType =
  | 'crayon'
  | 'marker'
  | 'pen'
  | 'watercolor'
  | 'rainbow'
  | 'bucket'
  | 'eraser'
  | 'stamp';

export type StampShape = 'heart' | 'star' | 'sun' | 'cloud' | 'flower' | 'turtle' | 'bee';

interface PaperBackground {
  id: string;
  name: string;
  color: string;
  borderClass: string;
}

const PAPER_BACKGROUNDS: PaperBackground[] = [
  { id: 'pure-white', name: 'Clean White', color: '#FFFFFF', borderClass: 'border-slate-300' },
  { id: 'warm-cream', name: 'Warm Cream Paper', color: '#FAF7F0', borderClass: 'border-amber-200' },
  { id: 'gentle-rose', name: 'Gentle Rose', color: '#FFF1F2', borderClass: 'border-rose-200' },
  { id: 'soft-mint', name: 'Mint Sage', color: '#F0FDF4', borderClass: 'border-emerald-200' },
  { id: 'night-sky', name: 'Midnight Paper', color: '#1E293B', borderClass: 'border-slate-700' },
];

const PALETTE_COLORS = [
  { hex: '#EF4444', label: 'Cherry Red' },
  { hex: '#F97316', label: 'Tangerine Orange' },
  { hex: '#F59E0B', label: 'Honey Gold' },
  { hex: '#FBBF24', label: 'Sunny Yellow' },
  { hex: '#84CC16', label: 'Lime Sprout' },
  { hex: '#10B981', label: 'Emerald Mint' },
  { hex: '#14B8A6', label: 'Lagoon Teal' },
  { hex: '#06B6D4', label: 'Ocean Aqua' },
  { hex: '#3B82F6', label: 'Sky Blue' },
  { hex: '#6366F1', label: 'Soft Indigo' },
  { hex: '#8B5CF6', label: 'Lavender Blossom' },
  { hex: '#D946EF', label: 'Orchid Pink' },
  { hex: '#EC4899', label: 'Bubblegum Rose' },
  { hex: '#92400E', label: 'Warm Earth' },
  { hex: '#78350F', label: 'Cozy Cocoa' },
  { hex: '#FFFFFF', label: 'Pure White' },
  { hex: '#94A3B8', label: 'Pebble Gray' },
  { hex: '#1E293B', label: 'Midnight Blue' },
  { hex: '#000000', label: 'Deep Charcoal' },
];

const BRUSH_SIZES = [
  { id: 'fine', size: 4, label: 'Fine' },
  { id: 'medium', size: 12, label: 'Medium' },
  { id: 'bold', size: 24, label: 'Bold' },
  { id: 'jumbo', size: 44, label: 'Jumbo' },
];

export const CalmPaintModal: React.FC = () => {
  const { showCalmPaintModal, setShowCalmPaintModal, activeTheme } = useApp();

  const isTurtleTheme = activeTheme?.category === 'turtle' || activeTheme?.id === 'theme-turtle';
  const isDinoTheme = activeTheme?.category === 'dinosaur' || activeTheme?.id === 'theme-dino';
  const isFrogTheme = activeTheme?.category === 'frog' || activeTheme?.id === 'theme-frog';

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Drawing tools state
  const [activeTool, setActiveTool] = useState<PaintToolType>('crayon');
  const [selectedColor, setSelectedColor] = useState<string>('#3B82F6');
  const [brushSize, setBrushSize] = useState<number>(12);
  const [showBrushSizePopover, setShowBrushSizePopover] = useState<boolean>(false);
  const [activeStamp, setActiveStamp] = useState<StampShape>('heart');
  const [paperBg, setPaperBg] = useState<PaperBackground>(PAPER_BACKGROUNDS[0]);

  // History & snapshots
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const [savedToast, setSavedToast] = useState<boolean>(false);
  const [showClearConfirm, setShowClearConfirm] = useState<boolean>(false);
  const [showTimerPopover, setShowTimerPopover] = useState<boolean>(false);

  const stimTimer = useStimTimeLimit({
    isOpen: showCalmPaintModal,
    isActiveSession: true,
  });

  // Drawing tracking refs
  const isDrawingRef = useRef<boolean>(false);
  const pointsRef = useRef<{ x: number; y: number }[]>([]);
  const rainbowHueRef = useRef<number>(0);

  // Safe back navigation
  const handleClose = useCallback(() => {
    setShowCalmPaintModal(false);
  }, [setShowCalmPaintModal]);

  useModalBackHandler(showCalmPaintModal, handleClose);

  // Save snapshot to history stack
  const saveSnapshot = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const dataUrl = canvas.toDataURL('image/png');
      setHistory((prev) => {
        const next = prev.slice(0, historyIndex + 1);
        if (next.length >= 25) next.shift();
        return [...next, dataUrl];
      });
      setHistoryIndex((prev) => Math.min(prev + 1, 24));
    } catch (err) {
      console.warn('Failed to snapshot canvas:', err);
    }
  }, [historyIndex]);

  // Restore snapshot from dataUrl
  const restoreSnapshot = useCallback(
    (dataUrl: string) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const img = new Image();
      img.onload = () => {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        ctx.restore();
      };
      img.src = dataUrl;
    },
    []
  );

  // Undo
  const handleUndo = useCallback(() => {
    if (historyIndex > 0) {
      const targetIndex = historyIndex - 1;
      setHistoryIndex(targetIndex);
      restoreSnapshot(history[targetIndex]);
      playChime('tap');
      triggerHaptic('selection');
    }
  }, [historyIndex, history, restoreSnapshot]);

  // Redo
  const handleRedo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const targetIndex = historyIndex + 1;
      setHistoryIndex(targetIndex);
      restoreSnapshot(history[targetIndex]);
      playChime('tap');
      triggerHaptic('selection');
    }
  }, [historyIndex, history, restoreSnapshot]);

  // Initialize or resize canvas
  const setupCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    const cssWidth = Math.max(300, Math.floor(rect.width));
    const cssHeight = Math.max(300, Math.floor(rect.height));
    const dpr = window.devicePixelRatio || 1;

    // Check if canvas already has content
    const hasExistingContent = historyIndex >= 0 && history[historyIndex];

    canvas.width = Math.floor(cssWidth * dpr);
    canvas.height = Math.floor(cssHeight * dpr);
    canvas.style.width = `${cssWidth}px`;
    canvas.style.height = `${cssHeight}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (hasExistingContent) {
      restoreSnapshot(history[historyIndex]);
    } else {
      // Fill canvas background
      ctx.save();
      ctx.fillStyle = paperBg.color;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
      // Initialize first snapshot
      const initialDataUrl = canvas.toDataURL('image/png');
      setHistory([initialDataUrl]);
      setHistoryIndex(0);
    }
  }, [paperBg.color, history, historyIndex, restoreSnapshot]);

  useEffect(() => {
    if (!showCalmPaintModal) return;
    // Small timeout to let flexbox container compute layout
    const timer = setTimeout(() => {
      setupCanvas();
    }, 50);

    const handleResize = () => {
      setupCanvas();
    };
    window.addEventListener('resize', handleResize);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', handleResize);
    };
  }, [showCalmPaintModal, setupCanvas]);

  // Keyboard shortcuts (Escape, Undo/Redo)
  useEffect(() => {
    if (!showCalmPaintModal) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showCalmPaintModal, handleUndo, handleRedo, handleClose]);

  // Flood fill algorithm
  const performFloodFill = (startX: number, startY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    if (startX < 0 || startX >= width || startY < 0 || startY >= height) return;

    const imgData = ctx.getImageData(0, 0, width, height);
    const data = imgData.data;

    const startIdx = (startY * width + startX) * 4;
    const targetR = data[startIdx];
    const targetG = data[startIdx + 1];
    const targetB = data[startIdx + 2];
    const targetA = data[startIdx + 3];

    // Parse fill color
    let fillR = 0;
    let fillG = 0;
    let fillB = 0;
    if (selectedColor.startsWith('#') && selectedColor.length === 7) {
      fillR = parseInt(selectedColor.slice(1, 3), 16);
      fillG = parseInt(selectedColor.slice(3, 5), 16);
      fillB = parseInt(selectedColor.slice(5, 7), 16);
    }
    const fillA = 255;

    // Check if target color is already almost identical
    if (
      Math.abs(targetR - fillR) < 12 &&
      Math.abs(targetG - fillG) < 12 &&
      Math.abs(targetB - fillB) < 12 &&
      Math.abs(targetA - fillA) < 12
    ) {
      return;
    }

    const matchTolerance = (idx: number) => {
      const dr = Math.abs(data[idx] - targetR);
      const dg = Math.abs(data[idx + 1] - targetG);
      const db = Math.abs(data[idx + 2] - targetB);
      const da = Math.abs(data[idx + 3] - targetA);
      return dr + dg + db + da < 36;
    };

    const stack: number[] = [startX, startY];
    const visited = new Uint8Array(width * height);
    visited[startY * width + startX] = 1;

    while (stack.length > 0) {
      const y = stack.pop()!;
      const x = stack.pop()!;

      const idx = (y * width + x) * 4;
      data[idx] = fillR;
      data[idx + 1] = fillG;
      data[idx + 2] = fillB;
      data[idx + 3] = fillA;

      // 4 directions
      if (x + 1 < width) {
        const nPos = y * width + (x + 1);
        if (!visited[nPos] && matchTolerance(nPos * 4)) {
          visited[nPos] = 1;
          stack.push(x + 1, y);
        }
      }
      if (x - 1 >= 0) {
        const nPos = y * width + (x - 1);
        if (!visited[nPos] && matchTolerance(nPos * 4)) {
          visited[nPos] = 1;
          stack.push(x - 1, y);
        }
      }
      if (y + 1 < height) {
        const nPos = (y + 1) * width + x;
        if (!visited[nPos] && matchTolerance(nPos * 4)) {
          visited[nPos] = 1;
          stack.push(x, y + 1);
        }
      }
      if (y - 1 >= 0) {
        const nPos = (y - 1) * width + x;
        if (!visited[nPos] && matchTolerance(nPos * 4)) {
          visited[nPos] = 1;
          stack.push(x, y - 1);
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
    saveSnapshot();
    playChime('tap');
    triggerHaptic('medium');
  };

  // Stamp drawing helper
  const drawStampOnCanvas = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    shape: StampShape,
    radius: number,
    color: string
  ) => {
    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2, radius * 0.1);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    switch (shape) {
      case 'heart': {
        const hR = radius * 0.85;
        ctx.beginPath();
        ctx.moveTo(x, y + hR * 0.35);
        ctx.bezierCurveTo(x, y - hR * 0.4, x - hR, y - hR * 0.7, x - hR, y - hR * 0.1);
        ctx.bezierCurveTo(x - hR, y + hR * 0.4, x - hR * 0.2, y + hR * 0.7, x, y + hR);
        ctx.bezierCurveTo(x + hR * 0.2, y + hR * 0.7, x + hR, y + hR * 0.4, x + hR, y - hR * 0.1);
        ctx.bezierCurveTo(x + hR, y - hR * 0.7, x, y - hR * 0.4, x, y + hR * 0.35);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'star': {
        const spikes = 5;
        const outerRadius = radius;
        const innerRadius = radius * 0.45;
        let rot = (Math.PI / 2) * 3;
        const step = Math.PI / spikes;

        ctx.beginPath();
        ctx.moveTo(x, y - outerRadius);
        for (let i = 0; i < spikes; i++) {
          let cx = x + Math.cos(rot) * outerRadius;
          let cy = y + Math.sin(rot) * outerRadius;
          ctx.lineTo(cx, cy);
          rot += step;

          cx = x + Math.cos(rot) * innerRadius;
          cy = y + Math.sin(rot) * innerRadius;
          ctx.lineTo(cx, cy);
          rot += step;
        }
        ctx.lineTo(x, y - outerRadius);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'sun': {
        const coreR = radius * 0.5;
        ctx.beginPath();
        ctx.arc(x, y, coreR, 0, Math.PI * 2);
        ctx.fill();

        for (let i = 0; i < 8; i++) {
          const angle = (i * Math.PI) / 4;
          const rayStart = coreR * 1.2;
          const rayEnd = radius;
          ctx.beginPath();
          ctx.moveTo(x + Math.cos(angle) * rayStart, y + Math.sin(angle) * rayStart);
          ctx.lineTo(x + Math.cos(angle) * rayEnd, y + Math.sin(angle) * rayEnd);
          ctx.lineWidth = Math.max(3, radius * 0.15);
          ctx.stroke();
        }
        break;
      }
      case 'cloud': {
        const cR = radius * 0.4;
        ctx.beginPath();
        ctx.arc(x - cR * 0.9, y + cR * 0.2, cR * 0.7, 0, Math.PI * 2);
        ctx.arc(x - cR * 0.3, y - cR * 0.4, cR * 0.85, 0, Math.PI * 2);
        ctx.arc(x + cR * 0.5, y - cR * 0.2, cR * 0.75, 0, Math.PI * 2);
        ctx.arc(x + cR * 0.9, y + cR * 0.3, cR * 0.6, 0, Math.PI * 2);
        ctx.arc(x, y + cR * 0.4, cR * 0.8, 0, Math.PI * 2);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'flower': {
        const petalR = radius * 0.35;
        for (let i = 0; i < 5; i++) {
          const angle = (i * 2 * Math.PI) / 5;
          const px = x + Math.cos(angle) * (radius * 0.55);
          const py = y + Math.sin(angle) * (radius * 0.55);
          ctx.beginPath();
          ctx.arc(px, py, petalR, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.beginPath();
        ctx.fillStyle = '#F59E0B'; // Warm honey flower center
        ctx.arc(x, y, petalR * 0.8, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'turtle': {
        // Cute sensory turtle shell
        const sR = radius * 0.7;
        ctx.beginPath();
        ctx.ellipse(x, y, sR, sR * 0.75, 0, 0, Math.PI * 2);
        ctx.fill();
        // Head
        ctx.beginPath();
        ctx.arc(x + sR * 0.9, y, sR * 0.35, 0, Math.PI * 2);
        ctx.fill();
        // 4 Flippers
        ctx.beginPath();
        ctx.ellipse(x + sR * 0.4, y - sR * 0.7, sR * 0.3, sR * 0.18, -Math.PI / 4, 0, Math.PI * 2);
        ctx.ellipse(x - sR * 0.4, y - sR * 0.7, sR * 0.3, sR * 0.18, Math.PI / 4, 0, Math.PI * 2);
        ctx.ellipse(x + sR * 0.4, y + sR * 0.7, sR * 0.3, sR * 0.18, Math.PI / 4, 0, Math.PI * 2);
        ctx.ellipse(x - sR * 0.4, y + sR * 0.7, sR * 0.3, sR * 0.18, -Math.PI / 4, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'bee': {
        // Cute Barnaby Bee stamp
        const bW = radius * 0.8;
        const bH = radius * 0.55;
        // Body
        ctx.beginPath();
        ctx.ellipse(x, y, bW, bH, 0, 0, Math.PI * 2);
        ctx.fill();
        // Wings
        ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.beginPath();
        ctx.ellipse(x - bW * 0.2, y - bH * 1.1, bW * 0.35, bH * 0.6, -Math.PI / 6, 0, Math.PI * 2);
        ctx.ellipse(x + bW * 0.2, y - bH * 1.1, bW * 0.35, bH * 0.6, Math.PI / 6, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
    }

    ctx.restore();
  };

  // Setup drawing context style based on active tool
  const applyToolStyle = (ctx: CanvasRenderingContext2D) => {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowBlur = 0;
    ctx.shadowColor = 'transparent';

    switch (activeTool) {
      case 'pen':
        ctx.lineWidth = Math.max(1.5, brushSize * 0.4);
        ctx.strokeStyle = selectedColor;
        ctx.globalAlpha = 1.0;
        break;
      case 'marker':
        ctx.lineWidth = brushSize;
        ctx.strokeStyle = selectedColor;
        ctx.globalAlpha = 1.0;
        break;
      case 'watercolor':
        ctx.lineWidth = brushSize * 1.35;
        ctx.strokeStyle = selectedColor;
        ctx.globalAlpha = 0.22;
        break;
      case 'rainbow': {
        ctx.lineWidth = brushSize;
        rainbowHueRef.current = (rainbowHueRef.current + 3) % 360;
        ctx.strokeStyle = `hsl(${rainbowHueRef.current}, 90%, 55%)`;
        ctx.globalAlpha = 1.0;
        break;
      }
      case 'eraser':
        ctx.lineWidth = brushSize * 1.6;
        ctx.strokeStyle = paperBg.color;
        ctx.globalAlpha = 1.0;
        break;
      case 'crayon':
      default:
        ctx.lineWidth = brushSize;
        ctx.strokeStyle = selectedColor;
        ctx.globalAlpha = 0.88;
        break;
    }
  };

  // Pointer event handlers with smooth Bezier curve interpolation
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (showBrushSizePopover) {
      setShowBrushSizePopover(false);
    }
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Capture pointer to guarantee mouse/touch tracking outside canvas boundaries
    canvas.setPointerCapture(e.pointerId);

    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;

    if (activeTool === 'bucket') {
      const deviceX = Math.floor(clientX * (canvas.width / rect.width));
      const deviceY = Math.floor(clientY * (canvas.height / rect.height));
      performFloodFill(deviceX, deviceY);
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const canvasX = clientX * scaleX;
    const canvasY = clientY * scaleY;

    if (activeTool === 'stamp') {
      const stampRadius = brushSize * 1.8;
      drawStampOnCanvas(ctx, canvasX, canvasY, activeStamp, stampRadius, selectedColor);
      saveSnapshot();
      playChime('tap');
      triggerHaptic('light');
      return;
    }

    isDrawingRef.current = true;
    pointsRef.current = [{ x: canvasX, y: canvasY }];

    ctx.save();
    applyToolStyle(ctx);
    ctx.beginPath();
    ctx.arc(canvasX, canvasY, (ctx.lineWidth * dpr) / 4, 0, Math.PI * 2);
    ctx.fillStyle = ctx.strokeStyle;
    ctx.fill();
    ctx.restore();

    triggerHaptic('selection');
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    e.preventDefault();

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const canvasX = (e.clientX - rect.left) * scaleX;
    const canvasY = (e.clientY - rect.top) * scaleY;

    pointsRef.current.push({ x: canvasX, y: canvasY });

    // Smooth Bezier interpolation when 3+ points exist
    if (pointsRef.current.length >= 3) {
      const pts = pointsRef.current;
      const p0 = pts[pts.length - 3];
      const p1 = pts[pts.length - 2];
      const p2 = pts[pts.length - 1];

      const mid1 = { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2 };
      const mid2 = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };

      ctx.save();
      applyToolStyle(ctx);

      ctx.beginPath();
      ctx.moveTo(mid1.x, mid1.y);
      ctx.quadraticCurveTo(p1.x, p1.y, mid2.x, mid2.y);
      ctx.stroke();

      ctx.restore();
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    e.preventDefault();

    const canvas = canvasRef.current;
    if (canvas && canvas.hasPointerCapture(e.pointerId)) {
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {}
    }

    isDrawingRef.current = false;
    pointsRef.current = [];
    saveSnapshot();
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isDrawingRef.current) {
      isDrawingRef.current = false;
      pointsRef.current = [];
      saveSnapshot();
    }
  };

  // Clear Canvas
  const handleConfirmClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.fillStyle = paperBg.color;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();

    saveSnapshot();
    setShowClearConfirm(false);
    playChime('clear');
    triggerHaptic('medium');
  };

  // Change paper background
  const handleChangePaperBg = (bg: PaperBackground) => {
    setPaperBg(bg);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Fill background under existing strokes
    ctx.save();
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = bg.color;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();

    saveSnapshot();
    playChime('tap');
    triggerHaptic('selection');
  };

  // Save / Export Drawing
  const handleSaveDrawing = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `beeyou-calm-art-${Date.now()}.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setSavedToast(true);
      playChime('complete');
      triggerHaptic('success');
      setTimeout(() => setSavedToast(false), 2400);
    } catch (err) {
      console.warn('Failed to export drawing:', err);
    }
  };

  if (!showCalmPaintModal) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('Calm Paint and Doodle Canvas')}
      className="fixed inset-0 z-[200] bg-slate-950/98 backdrop-blur-2xl flex flex-col text-slate-100 select-none animate-in fade-in duration-200"
    >
      {/* Calming Ambient Gradient Aura Background */}
      <div
        className={`absolute inset-0 pointer-events-none transition-colors duration-500 ${
          isFrogTheme
            ? 'bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-lime-950/30 via-slate-950 to-slate-950'
            : isTurtleTheme
            ? 'bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-950/30 via-slate-950 to-slate-950'
            : isDinoTheme
            ? 'bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-green-950/30 via-slate-950 to-slate-950'
            : 'bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950/30 via-slate-950 to-slate-950'
        }`}
      />

      {/* Top Glass Navigation & Actions Bar */}
      <header className="relative z-30 pt-[max(0.6rem,calc(env(safe-area-inset-top,0px)+0.4rem))] px-2 min-[360px]:px-2.5 sm:px-5 py-2.5 sm:py-3 flex items-center justify-between border-b border-white/10 backdrop-blur-md shrink-0 gap-1 min-[360px]:gap-1.5 sm:gap-2">
        {/* Left: Exit */}
        <button
          type="button"
          onClick={handleClose}
          aria-label={t('Exit Calm Paint')}
          className="flex items-center gap-1 sm:gap-1.5 px-2 min-[360px]:px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/10 text-slate-200 hover:text-white text-[11px] sm:text-xs font-black backdrop-blur-md transition-all active:scale-95 cursor-pointer shadow-xs shrink-0 whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-300 shrink-0" />
          <span>{t('Exit')}</span>
          <span className="hidden sm:inline text-[10px] font-mono text-slate-400 opacity-60 ml-0.5">[Esc]</span>
        </button>

        {/* Center: Title & Sticker */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 sm:shrink sm:min-w-0">
          <div
            data-testid="paint-header-icon"
            className="w-6 h-6 min-[360px]:w-7 min-[360px]:h-7 sm:w-8 sm:h-8 rounded-xl bg-white/10 border border-white/10 flex items-center justify-center p-1 shrink-0 shadow-xs"
          >
            <ArtCraftsSticker className="w-full h-full object-contain" />
          </div>
          <div className="hidden sm:block truncate min-w-0">
            <h1 className="text-sm sm:text-base font-black text-white leading-tight truncate">
              {t('Calm Paint & Doodle')}
            </h1>
            <p className="text-[10px] sm:text-xs text-slate-400 font-semibold truncate">
              {t('Relaxing Sensory Canvas')}
            </p>
          </div>
        </div>

        {/* Center-Right: Timer Controls */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <StimCountdownBadge
            limitMinutes={stimTimer.limitMinutes}
            remainingSeconds={stimTimer.remainingSeconds}
            progressFraction={stimTimer.progressFraction}
            showWrapUpWarning={stimTimer.showWrapUpWarning}
          />

          <div className="relative">
            <button
              type="button"
              data-testid="paint-timer-btn"
              onClick={() => setShowTimerPopover((p) => !p)}
              className={`flex items-center gap-1 px-1.5 min-[360px]:px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full border text-[10px] min-[360px]:text-[11px] sm:text-xs font-black backdrop-blur-md transition-all active:scale-95 cursor-pointer shadow-xs whitespace-nowrap ${
                stimTimer.remainingSeconds !== null && stimTimer.remainingSeconds > 0
                  ? 'bg-amber-400 text-amber-950 border-amber-300 ring-2 ring-amber-400/40 shadow-amber-500/20'
                  : 'bg-white/10 hover:bg-white/20 border-white/15 text-slate-200'
              }`}
              title={t('PIN-locked Caregiver Time Limit')}
            >
              <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-400 shrink-0" />
              <span className="whitespace-nowrap">
                {stimTimer.remainingSeconds !== null && stimTimer.remainingSeconds > 0
                  ? `${Math.ceil(stimTimer.remainingSeconds / 60)}m`
                  : t('Timer: Off')}
              </span>
            </button>

            <CaregiverStimWheelModal
              isOpen={showTimerPopover}
              onClose={() => setShowTimerPopover(false)}
              currentSeconds={stimTimer.remainingSeconds}
              onApplySeconds={(sec) => stimTimer.applyTimeLimit(sec)}
            />
          </div>
        </div>

        {/* Right: Undo, Redo, Clear, Save */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {/* Undo */}
          <button
            type="button"
            onClick={handleUndo}
            disabled={historyIndex <= 0}
            aria-label={t('Undo stroke')}
            title="Undo (Ctrl+Z)"
            className={`p-1.5 sm:p-2 rounded-xl border transition-all cursor-pointer ${
              historyIndex > 0
                ? 'bg-white/10 hover:bg-white/20 border-white/15 text-white active:scale-95'
                : 'bg-white/5 border-white/5 text-slate-500 cursor-not-allowed opacity-40'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          {/* Redo */}
          <button
            type="button"
            onClick={handleRedo}
            disabled={historyIndex >= history.length - 1}
            aria-label={t('Redo stroke')}
            title="Redo (Ctrl+Y)"
            className={`p-1.5 sm:p-2 rounded-xl border transition-all cursor-pointer ${
              historyIndex < history.length - 1
                ? 'bg-white/10 hover:bg-white/20 border-white/15 text-white active:scale-95'
                : 'bg-white/5 border-white/5 text-slate-500 cursor-not-allowed opacity-40'
            }`}
          >
            <RotateCw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          {/* Clear */}
          <button
            type="button"
            onClick={() => setShowClearConfirm(true)}
            aria-label={t('Clear canvas')}
            title={t('Clear canvas')}
            className="p-1.5 sm:p-2 rounded-xl bg-white/10 hover:bg-rose-500/20 border border-white/15 hover:border-rose-400/30 text-slate-300 hover:text-rose-300 transition-all active:scale-95 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          {/* Save Drawing */}
          <button
            type="button"
            onClick={handleSaveDrawing}
            aria-label={t('Save and download drawing')}
            title={t('Save Drawing')}
            className="flex items-center gap-1.5 px-2 min-[360px]:px-2.5 sm:px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white text-xs font-black shadow-md shadow-emerald-950/40 border border-emerald-300/30 transition-all active:scale-95 cursor-pointer"
          >
            {savedToast ? <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" /> : <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
            <span className="hidden sm:inline">{savedToast ? t('Saved!') : t('Save Art')}</span>
          </button>
        </div>
      </header>

      {/* Main Canvas Viewport Area */}
      <main
        ref={containerRef}
        className="relative z-10 flex-1 overflow-hidden flex items-center justify-center p-2 sm:p-4 touch-none"
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onWheel={(e) => {
            if (!isDrawingRef.current) {
              const delta = e.deltaY < 0 ? 2 : -2;
              setBrushSize((prev) => Math.min(64, Math.max(2, prev + delta)));
            }
          }}
          style={{
            touchAction: 'none',
            backgroundColor: paperBg.color,
          }}
          className={`touch-none rounded-2xl shadow-2xl border-2 ${paperBg.borderClass} cursor-crosshair max-w-full max-h-full transition-colors duration-200`}
        />

        {/* Clear Canvas Confirmation Toast / Modal */}
        {showClearConfirm && (
          <div className="absolute inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-150">
            <div className="bg-slate-900 border border-white/15 rounded-3xl p-6 max-w-sm w-full text-center shadow-2xl space-y-4">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center text-rose-300">
                <Trash2 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-black text-white">{t('Start with a fresh paper?')}</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                {t('This will gently clear your canvas so you can draw something new.')}
              </p>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowClearConfirm(false)}
                  className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 font-bold text-xs border border-white/10 transition-all active:scale-95 cursor-pointer"
                >
                  {t('Keep Drawing')}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmClear}
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs shadow-md border border-rose-400/30 transition-all active:scale-95 cursor-pointer"
                >
                  {t('Clear Paper')}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Floating Bottom Sensory Dock Toolbar */}
      <footer className="relative z-30 pb-[max(0.75rem,calc(env(safe-area-inset-bottom,0px)+0.5rem))] px-2 sm:px-4 pt-2 border-t border-white/10 bg-slate-950/90 backdrop-blur-xl flex flex-col gap-2 shrink-0">
        {/* Row 1: Tools & Sizes & Paper */}
        <div className="flex items-center justify-between gap-2 overflow-x-auto no-scrollbar py-0.5">
          {/* Tool Selectors */}
          <div className="flex items-center gap-1 bg-white/5 p-1 rounded-2xl border border-white/10 shrink-0">
            {/* Crayon */}
            <button
              type="button"
              onClick={() => {
                setActiveTool('crayon');
                playChime('tap');
                triggerHaptic('selection');
              }}
              title={t('Pastel Crayon')}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                activeTool === 'crayon'
                  ? 'bg-amber-500 text-amber-950 shadow-sm scale-105'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <Paintbrush className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">{t('Crayon')}</span>
            </button>

            {/* Marker */}
            <button
              type="button"
              onClick={() => {
                setActiveTool('marker');
                playChime('tap');
                triggerHaptic('selection');
              }}
              title={t('Color Marker')}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                activeTool === 'marker'
                  ? 'bg-blue-500 text-blue-950 shadow-sm scale-105'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <Paintbrush className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">{t('Marker')}</span>
            </button>

            {/* Fine Pen */}
            <button
              type="button"
              onClick={() => {
                setActiveTool('pen');
                playChime('tap');
                triggerHaptic('selection');
              }}
              title={t('Fine Pen')}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                activeTool === 'pen'
                  ? 'bg-indigo-500 text-white shadow-sm scale-105'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <PenLine className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">{t('Pen')}</span>
            </button>

            {/* Watercolor Wash */}
            <button
              type="button"
              onClick={() => {
                setActiveTool('watercolor');
                playChime('tap');
                triggerHaptic('selection');
              }}
              title={t('Soft Watercolor Wash')}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                activeTool === 'watercolor'
                  ? 'bg-teal-400 text-teal-950 shadow-sm scale-105'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <Droplets className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">{t('Watercolor')}</span>
            </button>

            {/* Rainbow Brush */}
            <button
              type="button"
              onClick={() => {
                setActiveTool('rainbow');
                playChime('tap');
                triggerHaptic('selection');
              }}
              title={t('Rainbow Brush')}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                activeTool === 'rainbow'
                  ? 'bg-gradient-to-r from-red-500 via-yellow-400 to-cyan-400 text-slate-950 font-black shadow-sm scale-105'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">{t('Rainbow')}</span>
            </button>

            {/* Paint Bucket Fill */}
            <button
              type="button"
              onClick={() => {
                setActiveTool('bucket');
                playChime('tap');
                triggerHaptic('selection');
              }}
              title={t('Paint Bucket Fill')}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                activeTool === 'bucket'
                  ? 'bg-emerald-500 text-emerald-950 shadow-sm scale-105'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <PaintBucket className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">{t('Fill')}</span>
            </button>

            {/* Eraser */}
            <button
              type="button"
              onClick={() => {
                setActiveTool('eraser');
                playChime('tap');
                triggerHaptic('selection');
              }}
              title={t('Sensory Eraser')}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                activeTool === 'eraser'
                  ? 'bg-rose-400 text-rose-950 shadow-sm scale-105'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <Eraser className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">{t('Eraser')}</span>
            </button>

            {/* Stamps */}
            <button
              type="button"
              onClick={() => {
                setActiveTool('stamp');
                playChime('tap');
                triggerHaptic('selection');
              }}
              title={t('Sensory Stamps')}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                activeTool === 'stamp'
                  ? 'bg-purple-500 text-white shadow-sm scale-105'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <Stamp className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">{t('Stamp')}</span>
            </button>
          </div>

          {/* Stroke Size Selector & Clickable Popover Trigger */}
          <div
            className="flex items-center gap-1 bg-white/5 p-1 rounded-2xl border border-white/10 shrink-0"
            onWheel={(e) => {
              e.preventDefault();
              const delta = e.deltaY < 0 ? 2 : -2;
              setBrushSize((prev) => Math.min(64, Math.max(2, prev + delta)));
              triggerHaptic('selection');
            }}
          >
            {/* Preset Clickable Buttons */}
            {BRUSH_SIZES.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  setBrushSize(b.size);
                  playChime('tap');
                  triggerHaptic('selection');
                }}
                title={`${t(b.label)} (${b.size}px)`}
                aria-label={`${t(b.label)} (${b.size}px)`}
                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center transition-all cursor-pointer active:scale-95 ${
                  brushSize === b.size
                    ? 'bg-amber-400 text-slate-950 shadow-md font-black scale-105'
                    : 'text-slate-300 hover:text-white hover:bg-white/10'
                }`}
              >
                <div
                  className="rounded-full bg-current transition-all"
                  style={{
                    width: `${Math.min(18, Math.max(4, b.size * 0.4))}px`,
                    height: `${Math.min(18, Math.max(4, b.size * 0.4))}px`,
                  }}
                />
              </button>
            ))}

            {/* Slider / Popover Toggle Button */}
            <button
              type="button"
              onClick={() => {
                setShowBrushSizePopover((prev) => !prev);
                playChime('tap');
                triggerHaptic('selection');
              }}
              title={t('Adjust Brush Size')}
              aria-label={t('Adjust Brush Size')}
              className={`flex items-center gap-1 px-2 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer active:scale-95 ${
                showBrushSizePopover
                  ? 'bg-white text-slate-950 font-black shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span className="text-[11px] font-mono font-bold">{brushSize}px</span>
            </button>
          </div>

          {/* Paper Background Swatches */}
          <div className="flex items-center gap-1 bg-white/5 p-1 rounded-2xl border border-white/10 shrink-0">
            {PAPER_BACKGROUNDS.map((bg) => (
              <button
                key={bg.id}
                type="button"
                onClick={() => handleChangePaperBg(bg)}
                title={bg.name}
                style={{ backgroundColor: bg.color }}
                className={`w-6 h-6 rounded-lg border-2 transition-all cursor-pointer shadow-xs ${
                  paperBg.id === bg.id ? 'ring-2 ring-amber-400 scale-110 border-white' : 'border-slate-500/50 hover:scale-105'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Floating Brush Size Popover (placed at footer root to escape overflow-x-auto) */}
        {showBrushSizePopover && (
          <>
            {/* Click outside to dismiss brush size popover */}
            <div
              className="fixed inset-0 z-40"
              onClick={() => setShowBrushSizePopover(false)}
            />

            <div
              className="absolute bottom-full mb-3 left-1/2 -translate-x-1/2 w-72 sm:w-80 p-3.5 rounded-2xl bg-slate-900/95 border-2 border-white/20 shadow-2xl backdrop-blur-xl z-50 animate-in fade-in zoom-in-95 duration-150"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-black text-white uppercase tracking-wider">
                    {t('Brush Size')}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-black font-mono">
                    {brushSize}px
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowBrushSizePopover(false)}
                    className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* 4 Clickable Preset Cards */}
              <div className="grid grid-cols-4 gap-1.5 mb-3">
                {BRUSH_SIZES.map((b) => {
                  const isSel = brushSize === b.size;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setBrushSize(b.size);
                        playChime('tap');
                        triggerHaptic('selection');
                      }}
                      className={`py-2 px-1 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer active:scale-95 ${
                        isSel
                          ? 'bg-amber-400 text-slate-950 border-amber-300 font-black shadow-md scale-102'
                          : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:border-white/20'
                      }`}
                    >
                      <div
                        className="rounded-full bg-current transition-all"
                        style={{
                          width: `${Math.min(20, Math.max(5, b.size * 0.45))}px`,
                          height: `${Math.min(20, Math.max(5, b.size * 0.45))}px`,
                        }}
                      />
                      <span className="text-[10px] font-bold leading-tight">{t(b.label)}</span>
                      <span className="text-[9px] opacity-75 font-mono">{b.size}px</span>
                    </button>
                  );
                })}
              </div>

              {/* Interactive Range Slider with Minus / Plus */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium">
                  <span>{t('Fine (2px)')}</span>
                  <span>{t('Jumbo (64px)')}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setBrushSize((prev) => Math.max(2, prev - 2));
                      triggerHaptic('selection');
                    }}
                    className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer active:scale-90"
                    title={t('Decrease size')}
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="range"
                    min="2"
                    max="64"
                    value={brushSize}
                    onChange={(e) => {
                      setBrushSize(Number(e.target.value));
                      triggerHaptic('selection');
                    }}
                    className="flex-1 h-2 bg-white/20 rounded-lg appearance-none cursor-pointer accent-amber-400"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setBrushSize((prev) => Math.min(64, prev + 2));
                      triggerHaptic('selection');
                    }}
                    className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer active:scale-90"
                    title={t('Increase size')}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Live Stroke Preview Dot with Current Color */}
              <div className="mt-3 pt-2 border-t border-white/10 flex items-center justify-between">
                <span className="text-[10px] text-slate-400 font-medium">{t('Live Stroke Preview')}</span>
                <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-white/5 border border-white/10">
                  <div
                    className="rounded-full shadow-xs transition-all"
                    style={{
                      width: `${Math.min(36, Math.max(3, brushSize * 0.65))}px`,
                      height: `${Math.min(36, Math.max(3, brushSize * 0.65))}px`,
                      backgroundColor: activeTool === 'eraser' ? '#FDA4AF' : selectedColor,
                    }}
                  />
                </div>
              </div>
            </div>
          </>
        )}

        {/* Row 2: Active Tool Sub-Bar (Stamps or Colors) */}
        {activeTool === 'stamp' ? (
          /* Stamp Shape Selector */
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider pl-1 shrink-0">
              {t('Stamp:')}
            </span>
            {(
              [
                { id: 'heart', label: 'Heart', icon: Heart },
                { id: 'star', label: 'Star', icon: Star },
                { id: 'sun', label: 'Sun', icon: Sun },
                { id: 'cloud', label: 'Cloud', icon: Cloud },
                { id: 'flower', label: 'Flower', icon: Flower2 },
                { id: 'turtle', label: 'Turtle', icon: CircleDot },
                { id: 'bee', label: 'Barnaby Bee', icon: CircleDot },
              ] as const
            ).map((s) => {
              const Icon = s.icon;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setActiveStamp(s.id);
                    playChime('tap');
                    triggerHaptic('selection');
                  }}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer shrink-0 ${
                    activeStamp === s.id
                      ? 'bg-purple-600 text-white border-purple-400 shadow-md scale-105'
                      : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t(s.label)}</span>
                </button>
              );
            })}
          </div>
        ) : (
          /* Palette Color Swatches - Strictly Concentric & Horizontally Aligned */
          <div className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar py-1">
            {PALETTE_COLORS.map((c) => {
              const isSelected = selectedColor.toLowerCase() === c.hex.toLowerCase();
              return (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => {
                    setSelectedColor(c.hex);
                    playChime('tap');
                    triggerHaptic('selection');
                  }}
                  title={c.label}
                  aria-label={c.label}
                  className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer group active:scale-95 transition-transform"
                >
                  {/* Concentric Selection Outer Ring */}
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full border-2 border-white pointer-events-none shadow-sm animate-in zoom-in-75 duration-100"
                    />
                  )}
                  {/* Inner Color Swatch Circle */}
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: c.hex }}
                    className={`rounded-full transition-all shrink-0 ${
                      isSelected
                        ? 'w-5.5 h-5.5 sm:w-6 sm:h-6 border border-black/25 shadow-xs'
                        : 'w-7 h-7 sm:w-8 sm:h-8 border border-white/20 group-hover:scale-105 shadow-xs'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        )}
      </footer>

      {/* Caregiver PIN-Protected Time Limit Finished Overlay */}
      <StimBreakFinishedOverlay
        isExpired={stimTimer.isExpired}
        onCloseTool={handleClose}
        onExtendTime={stimTimer.extendTime}
      />
    </div>
  );
};
