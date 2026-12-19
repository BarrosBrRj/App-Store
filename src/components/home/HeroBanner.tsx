import React from 'react';
import { Sparkles, Download, Star, ShieldCheck, Play } from 'lucide-react';
import { AppItem } from '../../types';
import { Button } from '../../design-system/Button';
import { Badge } from '../../design-system/Badge';

interface HeroBannerProps {
  apps: AppItem[];
  onSelectApp: (app: AppItem) => void;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({ apps, onSelectApp }) => {
  // Jogo principal da loja em destaque: Pregos 3D sempre que estiver na lista.
  const displayApp =
    apps.find((a) => a.slug === 'pregos-3d') || apps.find((a) => a.featured) || apps[0];

  if (!displayApp) return null;

  return (
    <div className="relative rounded-3xl overflow-hidden border border-slate-200/80 dark:border-slate-800/80 shadow-lg dark:shadow-2xl bg-slate-900">
      {/* Background artwork with gradient overlays */}
      <div className="absolute inset-0 z-0">
        <img
          src={displayApp.bannerUrl || displayApp.iconUrl || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&auto=format&fit=crop&q=80'}
          alt={displayApp.title}
          className="w-full h-full object-cover object-center opacity-35 scale-105 transition-transform duration-700 hover:scale-100"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/70 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/40 to-transparent" />
      </div>

      {/* Content */}
      <div className="relative z-10 p-5 sm:p-7 flex flex-col justify-end min-h-[260px] sm:min-h-[300px]">
        {/* Editorial Eyebrow */}
        <div className="flex items-center gap-2 mb-2">
          <Badge variant="purple" size="sm">
            <Sparkles className="w-3 h-3" />
            {displayApp.editorialHighlight || 'Destaque da Semana'}
          </Badge>
          <span className="text-xs text-indigo-300 font-semibold">
            {displayApp.categoryName}
          </span>
        </div>

        {/* Title & Tagline */}
        <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight max-w-xl">
          {displayApp.title}
        </h2>
        <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-lg line-clamp-2 leading-relaxed">
          {displayApp.tagline}
        </p>

        {/* Bottom CTA & App Identity */}
        <div className="flex items-center justify-between mt-5 gap-3 pt-3 border-t border-white/10">
          <div className="flex items-center gap-3">
            <img
              src={displayApp.iconUrl || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=200&auto=format&fit=crop&q=80'}
              alt={displayApp.title}
              className="w-12 h-12 rounded-2xl object-cover border border-white/20 shadow-md"
            />
            <div>
              <div className="flex items-center gap-1.5 text-xs text-slate-300 font-medium">
                <span>{displayApp.developerName}</span>
                {displayApp.developerVerified && (
                  <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
                )}
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <div className="flex items-center gap-1 text-xs text-amber-400 font-bold">
                  <Star className="w-3 h-3 fill-amber-400" />
                  <span>{displayApp.rating.toFixed(1)}</span>
                  <span className="text-slate-400 text-[10px] font-normal">
                    ({displayApp.reviewsCount})
                  </span>
                </div>
                <span className="text-slate-500 text-xs">•</span>
                <div className="flex items-center gap-1 text-xs text-slate-200 font-semibold bg-white/10 px-2 py-0.5 rounded-md">
                  <Download className="w-3 h-3 text-indigo-400" />
                  <span>
                    {displayApp.downloadsCount >= 1000
                      ? `${(displayApp.downloadsCount / 1000).toFixed(1)}k`
                      : displayApp.downloadsCount}{' '}
                    downloads
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {displayApp.isPlayable || displayApp.id === 'app-real-mente-agil-quiz' ? (
              <Button
                variant="primary"
                size="md"
                onClick={() => {
                  window.dispatchEvent(new CustomEvent('open_quiz_game'));
                }}
                leftIcon={<Play className="w-4 h-4 fill-current" />}
                className="bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-600 hover:to-purple-600 text-white font-bold shadow-lg"
              >
                Jogar Agora
              </Button>
            ) : (
              <Button
                variant="accent"
                size="md"
                onClick={() => onSelectApp(displayApp)}
                leftIcon={<Download className="w-4 h-4" />}
              >
                {displayApp.price === 0 ? 'Obter Grátis' : `Obter • R$ ${displayApp.price.toFixed(2)}`}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
