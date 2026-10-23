import React, { useState } from 'react';
import { Smartphone, Monitor } from 'lucide-react';
import { Header } from './Header';
import { BottomNav } from './BottomNav';
import { Footer } from './Footer';
import { OfflineIndicator } from '../pwa/OfflineIndicator';

interface MobileAppShellProps {
  children: React.ReactNode;
  currentTab: string;
  onSelectTab: (tab: string) => void;
  onOpenAuth: () => void;
  onOpenCommission?: () => void;
}

export const MobileAppShell: React.FC<MobileAppShellProps> = ({
  children,
  currentTab,
  onSelectTab,
  onOpenAuth,
  onOpenCommission,
}) => {
  const [forceMobileFrame, setForceMobileFrame] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col items-center justify-start antialiased selection:bg-indigo-600 selection:text-white transition-colors duration-200">
      {/* Offline Status Bar */}
      <OfflineIndicator />

      {/* Frame Preview Toggle for Desktop Review */}
      <div className="hidden lg:flex fixed bottom-4 right-4 z-50 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-700/80 rounded-full p-1 shadow-lg items-center gap-1">
        <button
          onClick={() => setForceMobileFrame(false)}
          className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
            !forceMobileFrame
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
          title="Visualização fluida para qualquer tela"
        >
          <Monitor className="w-3.5 h-3.5" />
          <span>Desktop</span>
        </button>
        <button
          onClick={() => setForceMobileFrame(true)}
          className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
            forceMobileFrame
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
          title="Simulação Mobile PWA (390px)"
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span>Mobile Frame</span>
        </button>
      </div>

      {/* Container wrapper (either full responsive or mobile frame preview) */}
      <div
        className={`w-full flex flex-col min-h-screen transition-all duration-300 ${
          forceMobileFrame
            ? 'max-w-md my-6 rounded-[40px] border-8 border-slate-300 dark:border-slate-800 shadow-2xl overflow-hidden min-h-[844px] bg-slate-50 dark:bg-slate-950'
            : 'max-w-5xl'
        }`}
      >
        {/* Header */}
        <Header
          currentTab={currentTab}
          onSelectTab={onSelectTab}
          onOpenAuth={onOpenAuth}
          onOpenCommission={onOpenCommission}
        />

        {/* Main Content Viewport */}
        <main className="flex-1 px-4 sm:px-6 pt-5 pb-20 sm:pb-12">
          {children}
        </main>

        {/* Global Footer with CDC & LGPD Legal Links */}
        <Footer onSelectTab={onSelectTab} currentTab={currentTab} />

        {/* Mobile Bottom Navigation Bar */}
        <BottomNav
          currentTab={currentTab}
          onSelectTab={onSelectTab}
          onOpenAuth={onOpenAuth}
        />
      </div>
    </div>
  );
};
