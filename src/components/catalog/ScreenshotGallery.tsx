import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ImageOff,
} from 'lucide-react';

interface ScreenshotGalleryProps {
  screenshots: string[];
  appTitle: string;
}

export const ScreenshotGallery: React.FC<ScreenshotGalleryProps> = ({
  screenshots: rawScreenshots,
  appTitle,
}) => {
  const screenshots = React.useMemo(() => {
    return Array.isArray(rawScreenshots)
      ? rawScreenshots
          .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
          .map((s) => s.trim())
      : [];
  }, [rawScreenshots]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isFullscreenOpen, setIsFullscreenOpen] = useState(false);
  const [fullscreenIndex, setFullscreenIndex] = useState(0);

  // Zoom and Pan states for the lightbox
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [panPosition, setPanPosition] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [imageErrorMap, setImageErrorMap] = useState<Record<number, boolean>>({});

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  // Dragging and touch references
  const dragStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lastPanRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const touchEndXRef = useRef<number | null>(null);
  const initialPinchDistRef = useRef<number | null>(null);
  const initialPinchZoomRef = useRef<number>(1);
  const lastTapTimeRef = useRef<number>(0);

  // Reset zoom & pan when image changes
  const resetZoom = useCallback(() => {
    setZoomLevel(1);
    setPanPosition({ x: 0, y: 0 });
    dragStartRef.current = { x: 0, y: 0 };
    lastPanRef.current = { x: 0, y: 0 };
  }, []);

  // Update carousel scroll boundaries & active index
  const handleScroll = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    setCanScrollLeft(el.scrollLeft > 10);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 10);

    const cardWidth = 280;
    const index = Math.round(el.scrollLeft / cardWidth);
    const clamped = Math.max(0, Math.min(index, screenshots.length - 1));
    setActiveIndex(clamped);
  }, [screenshots.length]);

  useEffect(() => {
    handleScroll();
    const el = scrollContainerRef.current;
    if (el) {
      el.addEventListener('scroll', handleScroll, { passive: true });
      window.addEventListener('resize', handleScroll);
    }
    return () => {
      if (el) el.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, [handleScroll]);

  // Scroll carousel manually via buttons or dot click
  const scrollToIndex = (index: number) => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const cards = el.querySelectorAll<HTMLElement>('.screenshot-card');
    if (cards[index]) {
      cards[index].scrollIntoView({
        behavior: 'smooth',
        inline: 'start',
        block: 'nearest',
      });
      setActiveIndex(index);
    }
  };

  const scrollByDirection = (direction: 'left' | 'right') => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const scrollAmount = el.clientWidth * 0.75;
    el.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
  };

  // Fullscreen controls
  const openFullscreen = (index: number) => {
    setFullscreenIndex(index);
    resetZoom();
    setIsFullscreenOpen(true);
  };

  const closeFullscreen = useCallback(() => {
    setIsFullscreenOpen(false);
    resetZoom();
  }, [resetZoom]);

  const nextFullscreen = useCallback(() => {
    resetZoom();
    setFullscreenIndex((prev) => (prev < screenshots.length - 1 ? prev + 1 : 0));
  }, [screenshots.length, resetZoom]);

  const prevFullscreen = useCallback(() => {
    resetZoom();
    setFullscreenIndex((prev) => (prev > 0 ? prev - 1 : screenshots.length - 1));
  }, [screenshots.length, resetZoom]);

  // Zoom manipulation helpers
  const zoomIn = () => {
    setZoomLevel((prev) => Math.min(3.5, Number((prev + 0.5).toFixed(1))));
  };

  const zoomOut = () => {
    setZoomLevel((prev) => {
      const next = Math.max(1, Number((prev - 0.5).toFixed(1)));
      if (next === 1) {
        setPanPosition({ x: 0, y: 0 });
      }
      return next;
    });
  };

  const toggleDoubleTapZoom = (clientX?: number, clientY?: number) => {
    setZoomLevel((prev) => {
      if (prev > 1) {
        setPanPosition({ x: 0, y: 0 });
        return 1;
      } else {
        if (clientX !== undefined && clientY !== undefined && typeof window !== 'undefined') {
          const offsetX = (window.innerWidth / 2 - clientX) * 0.8;
          const offsetY = (window.innerHeight / 2 - clientY) * 0.8;
          setPanPosition({ x: Math.max(-150, Math.min(150, offsetX)), y: Math.max(-150, Math.min(150, offsetY)) });
        }
        return 2;
      }
    });
  };

  // Mouse wheel to zoom
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (e.deltaY < 0) {
      // Wheel up -> zoom in
      setZoomLevel((prev) => Math.min(3.5, Number((prev + 0.25).toFixed(2))));
    } else {
      // Wheel down -> zoom out
      setZoomLevel((prev) => {
        const next = Math.max(1, Number((prev - 0.25).toFixed(2)));
        if (next === 1) setPanPosition({ x: 0, y: 0 });
        return next;
      });
    }
  };

  // Mouse drag handlers for panning
  const handleMouseDown = (e: React.MouseEvent) => {
    if (zoomLevel <= 1) return;
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX - panPosition.x, y: e.clientY - panPosition.y };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || zoomLevel <= 1) return;
    const maxPanX = 250 * (zoomLevel - 1);
    const maxPanY = 250 * (zoomLevel - 1);
    const newX = Math.max(-maxPanX, Math.min(maxPanX, e.clientX - dragStartRef.current.x));
    const newY = Math.max(-maxPanY, Math.min(maxPanY, e.clientY - dragStartRef.current.y));
    setPanPosition({ x: newX, y: newY });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Touch handlers (supporting pinch-to-zoom, pan when zoomed, and swipe when not zoomed)
  const handleTouchStart = (e: React.TouchEvent) => {
    const touches = e.touches;
    if (!touches || touches.length === 0) return;

    if (touches.length === 2) {
      // Pinch gesture start
      const dist = Math.hypot(
        touches[0].clientX - touches[1].clientX,
        touches[0].clientY - touches[1].clientY
      );
      initialPinchDistRef.current = dist;
      initialPinchZoomRef.current = zoomLevel;
      touchStartXRef.current = null;
      touchEndXRef.current = null;
    } else if (touches.length === 1) {
      const now = Date.now();
      const clientX = touches[0].clientX;
      const clientY = touches[0].clientY;

      // Check for double-tap
      if (now - lastTapTimeRef.current < 300) {
        toggleDoubleTapZoom(clientX, clientY);
        lastTapTimeRef.current = 0;
        return;
      }
      lastTapTimeRef.current = now;

      touchStartXRef.current = clientX;
      touchStartYRef.current = clientY;
      touchEndXRef.current = clientX;

      if (zoomLevel > 1) {
        setIsDragging(true);
        dragStartRef.current = { x: clientX - panPosition.x, y: clientY - panPosition.y };
      }
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const touches = e.touches;
    if (!touches || touches.length === 0) return;

    if (touches.length === 2 && initialPinchDistRef.current !== null) {
      // Handle pinch zoom
      const currentDist = Math.hypot(
        touches[0].clientX - touches[1].clientX,
        touches[0].clientY - touches[1].clientY
      );
      const scale = currentDist / initialPinchDistRef.current;
      const newZoom = Math.max(1, Math.min(3.5, Number((initialPinchZoomRef.current * scale).toFixed(2))));
      setZoomLevel(newZoom);
      if (newZoom === 1) {
        setPanPosition({ x: 0, y: 0 });
      }
    } else if (touches.length === 1) {
      const clientX = touches[0].clientX;
      const clientY = touches[0].clientY;
      touchEndXRef.current = clientX;

      if (zoomLevel > 1 && isDragging) {
        const maxPanX = 250 * (zoomLevel - 1);
        const maxPanY = 250 * (zoomLevel - 1);
        const newX = Math.max(-maxPanX, Math.min(maxPanX, clientX - dragStartRef.current.x));
        const newY = Math.max(-maxPanY, Math.min(maxPanY, clientY - dragStartRef.current.y));
        setPanPosition({ x: newX, y: newY });
      }
    }
  };

  const handleTouchEnd = () => {
    initialPinchDistRef.current = null;
    setIsDragging(false);

    // Only allow swipe navigation if not zoomed in
    if (zoomLevel === 1 && touchStartXRef.current !== null && touchEndXRef.current !== null) {
      const diffX = touchStartXRef.current - touchEndXRef.current;
      const minSwipeDistance = 45;

      if (diffX > minSwipeDistance) {
        nextFullscreen();
      } else if (diffX < -minSwipeDistance) {
        prevFullscreen();
      }
    }

    touchStartXRef.current = null;
    touchStartYRef.current = null;
    touchEndXRef.current = null;
  };

  // Keyboard navigation when in fullscreen
  useEffect(() => {
    if (!isFullscreenOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (zoomLevel > 1) {
          resetZoom();
        } else {
          closeFullscreen();
        }
      } else if (e.key === 'ArrowRight' && zoomLevel === 1) {
        nextFullscreen();
      } else if (e.key === 'ArrowLeft' && zoomLevel === 1) {
        prevFullscreen();
      } else if (e.key === '+' || e.key === '=') {
        zoomIn();
      } else if (e.key === '-') {
        zoomOut();
      } else if (e.key === '0') {
        resetZoom();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [isFullscreenOpen, zoomLevel, nextFullscreen, prevFullscreen, closeFullscreen, resetZoom]);

  if (!screenshots || screenshots.length === 0) return null;

  return (
    <div className="space-y-2.5">
      {/* Header bar: Title + Counter & Navigation Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
            Capturas de Tela & Prévia
          </h3>
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800">
            {activeIndex + 1} de {screenshots.length}
          </span>
        </div>

        {/* Carousel navigation chevrons */}
        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-1">
            <button
              type="button"
              onClick={() => scrollByDirection('left')}
              disabled={!canScrollLeft}
              className={`p-1.5 rounded-lg border transition cursor-pointer ${
                canScrollLeft
                  ? 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 shadow-xs'
                  : 'opacity-30 border-transparent text-slate-400 cursor-not-allowed'
              }`}
              title="Voltar captura"
              aria-label="Voltar captura"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => scrollByDirection('right')}
              disabled={!canScrollRight}
              className={`p-1.5 rounded-lg border transition cursor-pointer ${
                canScrollRight
                  ? 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 shadow-xs'
                  : 'opacity-30 border-transparent text-slate-400 cursor-not-allowed'
              }`}
              title="Avançar captura"
              aria-label="Avançar captura"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Horizontal Carousel Container */}
      <div className="relative group">
        <div
          ref={scrollContainerRef}
          className="flex gap-3 overflow-x-auto pb-2 scroll-smooth snap-x snap-mandatory scrollbar-none select-none -mx-1 px-1"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {screenshots.map((shot, idx) => (
            <div
              key={idx}
              onClick={() => openFullscreen(idx)}
              className="screenshot-card relative shrink-0 snap-start rounded-2xl overflow-hidden cursor-pointer group/card border border-slate-200/90 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 shadow-md hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5"
              style={{
                width: 'clamp(240px, 60vw, 320px)',
                aspectRatio: '16/10',
              }}
            >
              <img
                src={shot}
                alt={`${appTitle} - Captura ${idx + 1}`}
                className="w-full h-full object-cover group-hover/card:scale-102 transition-transform duration-300"
                loading="lazy"
                onError={() => {
                  setImageErrorMap((prev) => ({ ...prev, [idx]: true }));
                }}
              />

              {/* Gradient Overlay & Zoom Indication */}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent opacity-0 group-hover/card:opacity-100 transition-opacity duration-200 flex items-end justify-between p-3">
                <span className="text-[11px] font-medium text-white/90 drop-shadow-sm flex items-center gap-1.5">
                  <ZoomIn className="w-3.5 h-3.5 text-amber-400" />
                  Toque para ampliar
                </span>
                <div className="p-1.5 rounded-lg bg-white/20 backdrop-blur-md text-white shadow-xs">
                  <Maximize2 className="w-3.5 h-3.5" />
                </div>
              </div>

              {/* Number Badge Pill on Image */}
              <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-slate-950/70 backdrop-blur-md text-[10px] font-semibold text-white/90 border border-white/10 shadow-xs pointer-events-none">
                {idx + 1}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Dots Pagination */}
      <div className="flex items-center justify-center gap-1.5 pt-1">
        {screenshots.map((_, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => scrollToIndex(idx)}
            className={`transition-all duration-300 rounded-full cursor-pointer ${
              activeIndex === idx
                ? 'w-6 h-2 bg-indigo-600 dark:bg-indigo-400'
                : 'w-2 h-2 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400 dark:hover:bg-slate-600'
            }`}
            title={`Ir para captura ${idx + 1}`}
            aria-label={`Ir para captura ${idx + 1}`}
          />
        ))}
      </div>

      {/* ========================================================================= */}
      {/* FULLSCREEN LIGHTBOX WITH REAL ZOOM & PAN (Rendered via Body Portal)       */}
      {/* ========================================================================= */}
      {isFullscreenOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] bg-black/95 backdrop-blur-md flex flex-col justify-between select-none animate-in fade-in duration-200"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onWheel={handleWheel}
            onMouseUp={handleMouseUp}
          >
            {/* Top Bar: Title, Zoom Controls & Close Button */}
            <div className="relative z-20 flex items-center justify-between px-4 sm:px-6 py-3.5 bg-gradient-to-b from-black/90 via-black/60 to-transparent">
              <div className="flex items-center gap-3 min-w-0">
                <div className="space-y-0.5">
                  <h4 className="text-sm font-bold text-white truncate max-w-[200px] sm:max-w-md">
                    {appTitle}
                  </h4>
                  <p className="text-xs text-slate-400 font-medium">
                    Captura {fullscreenIndex + 1} de {screenshots.length}
                  </p>
                </div>
              </div>

              {/* Center/Right Toolbar: Zoom Controls & Close */}
              <div className="flex items-center gap-1.5 sm:gap-2">
                <div className="flex items-center bg-white/10 backdrop-blur-md rounded-xl p-1 border border-white/10 shadow-lg">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      zoomOut();
                    }}
                    disabled={zoomLevel <= 1}
                    className="p-1.5 rounded-lg text-white hover:bg-white/15 disabled:opacity-30 disabled:hover:bg-transparent transition cursor-pointer"
                    title="Diminuir zoom (-)"
                    aria-label="Diminuir zoom"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      resetZoom();
                    }}
                    className="px-2 py-1 text-[11px] font-bold text-white hover:bg-white/15 rounded-lg transition cursor-pointer min-w-[48px] text-center"
                    title="Redefinir zoom para 100%"
                    aria-label="Redefinir zoom"
                  >
                    {Math.round(zoomLevel * 100)}%
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      zoomIn();
                    }}
                    disabled={zoomLevel >= 3.5}
                    className="p-1.5 rounded-lg text-white hover:bg-white/15 disabled:opacity-30 disabled:hover:bg-transparent transition cursor-pointer"
                    title="Aumentar zoom (+)"
                    aria-label="Aumentar zoom"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>

                  {zoomLevel > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        resetZoom();
                      }}
                      className="p-1.5 rounded-lg text-amber-300 hover:bg-white/15 transition cursor-pointer ml-0.5"
                      title="Voltar ao tamanho normal (0)"
                      aria-label="Voltar ao tamanho normal"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    closeFullscreen();
                  }}
                  className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer ml-1"
                  title="Fechar (ESC)"
                  aria-label="Fechar"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Central Stage: Zoomable & Pannable Image Area */}
            <div
              className={`relative flex-1 flex items-center justify-center p-2 sm:p-6 overflow-hidden ${
                zoomLevel > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in'
              }`}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onDoubleClick={(e) => {
                e.stopPropagation();
                toggleDoubleTapZoom(e.clientX, e.clientY);
              }}
            >
              {/* Previous Button (Only active when scale === 1 to prevent interfering with pan) */}
              {screenshots.length > 1 && zoomLevel === 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    prevFullscreen();
                  }}
                  className="absolute left-3 sm:left-6 z-10 p-3 rounded-full bg-white/15 hover:bg-white/30 text-white backdrop-blur-md transition-all hover:scale-105 cursor-pointer shadow-xl"
                  title="Captura anterior (Seta esquerda)"
                  aria-label="Captura anterior"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
              )}

              {/* Main Image with Smooth Dynamic Transform */}
              <div className="relative max-h-full max-w-full flex items-center justify-center transition-transform duration-75">
                {imageErrorMap[fullscreenIndex] ? (
                  <div className="p-8 rounded-2xl bg-white/5 border border-white/10 flex flex-col items-center justify-center text-center space-y-2 text-slate-400">
                    <ImageOff className="w-10 h-10 text-slate-500" />
                    <p className="text-sm">Não foi possível carregar a imagem em alta resolução.</p>
                  </div>
                ) : (
                  <img
                    src={screenshots[fullscreenIndex]}
                    alt={`${appTitle} captura ampliada ${fullscreenIndex + 1}`}
                    draggable={false}
                    className="max-h-[75vh] max-w-[92vw] w-auto h-auto object-contain rounded-2xl shadow-2xl border border-white/10 select-none will-change-transform"
                    style={{
                      transform: `scale(${zoomLevel}) translate(${panPosition.x / zoomLevel}px, ${panPosition.y / zoomLevel}px)`,
                      transition: isDragging ? 'none' : 'transform 0.15s ease-out',
                    }}
                    onError={() => {
                      setImageErrorMap((prev) => ({ ...prev, [fullscreenIndex]: true }));
                    }}
                  />
                )}
              </div>

              {/* Next Button (Only active when scale === 1 to prevent interfering with pan) */}
              {screenshots.length > 1 && zoomLevel === 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    nextFullscreen();
                  }}
                  className="absolute right-3 sm:right-6 z-10 p-3 rounded-full bg-white/15 hover:bg-white/30 text-white backdrop-blur-md transition-all hover:scale-105 cursor-pointer shadow-xl"
                  title="Próxima captura (Seta direita)"
                  aria-label="Próxima captura"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              )}
            </div>

            {/* Bottom Bar: Thumbnails Strip + Bolinhas + Counter & Usage Hint */}
            <div className="relative z-20 px-4 py-3.5 bg-gradient-to-t from-black/90 via-black/50 to-transparent flex flex-col items-center gap-2.5">
              {/* Mini Thumbnails Row */}
              <div className="flex items-center gap-2 overflow-x-auto max-w-full py-1 px-2 scrollbar-none">
                {screenshots.map((shot, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      resetZoom();
                      setFullscreenIndex(idx);
                    }}
                    className={`relative shrink-0 rounded-lg overflow-hidden transition-all duration-150 cursor-pointer ${
                      fullscreenIndex === idx
                        ? 'ring-2 ring-amber-400 scale-105 opacity-100 shadow-md shadow-amber-500/30'
                        : 'opacity-50 hover:opacity-80'
                    }`}
                    style={{ width: '56px', height: '36px' }}
                  >
                    <img
                      src={shot}
                      alt={`Miniatura ${idx + 1}`}
                      className="w-full h-full object-cover"
                      onError={() => {
                        setImageErrorMap((prev) => ({ ...prev, [idx]: true }));
                      }}
                    />
                  </button>
                ))}
              </div>

              {/* Position Indicator & Interaction Hint */}
              <div className="flex items-center justify-between w-full max-w-md text-xs text-slate-400 px-2">
                <span className="text-[11px] text-slate-300">
                  {zoomLevel > 1 ? 'Arraste para mover • Toque duplo para redefinir' : 'Toque duplo ou use pinça para zoom'}
                </span>
                <div className="flex items-center gap-1.5">
                  {screenshots.map((_, idx) => (
                    <span
                      key={idx}
                      className={`rounded-full transition-all duration-200 ${
                        fullscreenIndex === idx ? 'w-5 h-1.5 bg-amber-400' : 'w-1.5 h-1.5 bg-white/30'
                      }`}
                    />
                  ))}
                </div>
                <span className="font-semibold text-white/90 text-xs">
                  {fullscreenIndex + 1} / {screenshots.length}
                </span>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
