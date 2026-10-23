import React from 'react';
import { WifiOff } from 'lucide-react';
import { usePWA } from '../../context/PWAContext';

export const OfflineIndicator: React.FC = () => {
  const { isOnline } = usePWA();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 sm:bottom-6 left-4 right-4 sm:left-auto sm:right-6 z-50 flex items-center justify-center gap-2 rounded-xl bg-amber-500/90 text-slate-950 px-4 py-2 text-xs font-semibold shadow-xl backdrop-blur-md animate-bounce">
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>Modo Offline — O App Store Premium está carregando do cache PWA local.</span>
    </div>
  );
};
