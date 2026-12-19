/**
 * App Store Premium - Marketplace PWA Mobile-First
 * Architecture: Clean Architecture with Repository Pattern, Reactive In-Memory & Persistent Storage
 * Authentication: Firebase Authentication (Google Auth + Email/Password + Password Reset)
 * Security: Firestore Security Rules on collections: users, favorites, library, reviews, apps
 * Creator Revenue Share: 80% Creator / 20% Platform (Configurable)
 */

import React, { useState, useEffect, useCallback } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DatabaseProvider, useDatabase } from './context/DatabaseContext';
import { PWAProvider } from './context/PWAContext';
import { ThemeProvider } from './context/ThemeContext';
import { MobileAppShell } from './components/layout/MobileAppShell';
import { HomePage } from './components/home/HomePage';
import { GamesView } from './components/games/GamesView';
import { AppsView } from './components/apps/AppsView';
import { AppDetailModal } from './components/home/AppDetailModal';
import { AuthModal } from './components/auth/AuthModal';
import { AuthErrorToast } from './components/auth/AuthErrorToast';
import { CommissionConfigModal } from './components/admin/CommissionConfigModal';
import { UserProfileView } from './components/profile/UserProfileView';
import { UserLibraryView } from './components/library/UserLibraryView';
import { SavedAppsView } from './components/saved/SavedAppsView';
import { DeveloperWalletPage } from './components/wallet/DeveloperWalletPage';
import { TermsOfServiceView } from './components/legal/TermsOfServiceView';
import { PrivacyPolicyView } from './components/legal/PrivacyPolicyView';
import { AppItem } from './types';
import { QuizGameModal } from './components/quiz/QuizGameModal';
import { SubmitAppModal } from './components/catalog/SubmitAppModal';
import { ErrorBoundary } from './components/common/ErrorBoundary';

const SUBMIT_MODAL_STORAGE_KEY = 'appstore_is_submit_modal_open';
const CURRENT_TAB_STORAGE_KEY = 'appstore_current_tab';

const MainContent: React.FC = () => {
  // Navigation tab state with persistence so returning to the tab never resets the view
  const [currentTab, setCurrentTab] = useState<string>(() => {
    try {
      const savedTab = localStorage.getItem(CURRENT_TAB_STORAGE_KEY);
      if (
        savedTab &&
        [
          'hoje',
          'jogos',
          'apps',
          'biblioteca',
          'salvos',
          'favoritos',
          'perfil',
          'carteira',
          'financeiro',
          'termos',
          'privacidade',
        ].includes(savedTab)
      ) {
        return savedTab;
      }
    } catch {}
    return 'hoje';
  });

  const [selectedApp, setSelectedApp] = useState<AppItem | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState<boolean>(false);
  const [isCommissionOpen, setIsCommissionOpen] = useState<boolean>(false);
  const [isQuizOpen, setIsQuizOpen] = useState<boolean>(false);
  const { isAdmin } = useAuth();
  const { apps } = useDatabase();

  // Submit Modal open state with durable persistence across page focus/blur, visibility changes, and tab switches
  const [isSubmitAppOpen, setIsSubmitAppOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SUBMIT_MODAL_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const handleSelectApp = useCallback((app: AppItem) => {
    setSelectedApp(app);
    try { window.history.pushState(null, '', `/app/${app.slug}`); } catch {}
  }, []);
  const handleOpenCommission = useCallback(() => {
    if (isAdmin) {
      setIsCommissionOpen(true);
    }
  }, [isAdmin]);
  const handleOpenAuth = useCallback(() => setIsAuthOpen(true), []);
  const handleCloseAppDetail = useCallback(() => {
    setSelectedApp(null);
    try { if (window.location.pathname.startsWith('/app/')) window.history.pushState(null, '', '/'); } catch {}
  }, []);
  const handlePlayQuiz = useCallback(() => setIsQuizOpen(true), []);
  const handleCloseQuiz = useCallback(() => setIsQuizOpen(false), []);
  const handleCloseAuth = useCallback(() => setIsAuthOpen(false), []);
  const handleCloseCommission = useCallback(() => setIsCommissionOpen(false), []);

  const handleOpenSubmitApp = useCallback(() => {
    setIsSubmitAppOpen(true);
    try {
      localStorage.setItem(SUBMIT_MODAL_STORAGE_KEY, 'true');
    } catch {}
  }, []);

  const handleCloseSubmitApp = useCallback(() => {
    setIsSubmitAppOpen(false);
    try {
      localStorage.removeItem(SUBMIT_MODAL_STORAGE_KEY);
    } catch {}
  }, []);

  const handleNavigateToProfile = useCallback(() => {
    setCurrentTab('perfil');
    try {
      localStorage.setItem(CURRENT_TAB_STORAGE_KEY, 'perfil');
    } catch {}
  }, []);

  const handleExplore = useCallback(() => {
    setCurrentTab('hoje');
    try {
      localStorage.setItem(CURRENT_TAB_STORAGE_KEY, 'hoje');
    } catch {}
  }, []);

  const handleSelectTab = useCallback((tab: string) => {
    setCurrentTab(tab);
    try {
      localStorage.setItem(CURRENT_TAB_STORAGE_KEY, tab);
    } catch {}
    try {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {}
  }, []);

  // Synchronize submit modal open state to storage
  useEffect(() => {
    try {
      if (isSubmitAppOpen) {
        localStorage.setItem(SUBMIT_MODAL_STORAGE_KEY, 'true');
      } else {
        localStorage.removeItem(SUBMIT_MODAL_STORAGE_KEY);
      }
    } catch {}
  }, [isSubmitAppOpen]);

  // Ensure modal state is preserved whenever tab visibility changes or window regains focus
  useEffect(() => {
    const handleRecheckModalState = () => {
      try {
        const shouldBeOpen = localStorage.getItem(SUBMIT_MODAL_STORAGE_KEY) === 'true';
        if (shouldBeOpen && !isSubmitAppOpen) {
          setIsSubmitAppOpen(true);
        }
      } catch {}
    };

    window.addEventListener('focus', handleRecheckModalState);
    window.addEventListener('visibilitychange', handleRecheckModalState);
    window.addEventListener('pageshow', handleRecheckModalState);
    window.addEventListener('storage', handleRecheckModalState);

    return () => {
      window.removeEventListener('focus', handleRecheckModalState);
      window.removeEventListener('visibilitychange', handleRecheckModalState);
      window.removeEventListener('pageshow', handleRecheckModalState);
      window.removeEventListener('storage', handleRecheckModalState);
    };
  }, [isSubmitAppOpen]);

  // Link próprio por app: /app/<slug> abre a ficha direto (compartilhável)
  useEffect(() => {
    const openFromUrl = () => {
      const match = window.location.pathname.match(/^\/app\/([a-z0-9-]+)/i);
      if (match) {
        const found = apps.find((a) => a.slug === match[1]);
        if (found) setSelectedApp(found);
      } else {
        setSelectedApp(null);
      }
    };
    openFromUrl();
    window.addEventListener('popstate', openFromUrl);
    return () => window.removeEventListener('popstate', openFromUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apps.length]);

  // Global listeners for modals
  useEffect(() => {
    const handleOpenQuiz = () => {
      setIsQuizOpen(true);
    };
    const handleOpenSubmit = () => {
      handleOpenSubmitApp();
    };
    const handleOpenAppDetail = (e: any) => {
      if (e.detail) {
        setSelectedApp(e.detail);
      }
    };

    window.addEventListener('open_quiz_game', handleOpenQuiz);
    window.addEventListener('open_submit_app', handleOpenSubmit);
    window.addEventListener('open_app_detail', handleOpenAppDetail);
    return () => {
      window.removeEventListener('open_quiz_game', handleOpenQuiz);
      window.removeEventListener('open_submit_app', handleOpenSubmit);
      window.removeEventListener('open_app_detail', handleOpenAppDetail);
    };
  }, [handleOpenSubmitApp]);

  return (
    <>
      {/* Floating Global Authentication Error Alert / Toast */}
      <AuthErrorToast />

      <MobileAppShell
        currentTab={currentTab}
        onSelectTab={handleSelectTab}
        onOpenAuth={handleOpenAuth}
      >
      {/* Route: 'hoje' - Home com destaques gerais */}
      {currentTab === 'hoje' && (
        <HomePage
          onSelectApp={handleSelectApp}
          onOpenSubmitApp={handleOpenSubmitApp}
        />
      )}

      {/* Route: 'jogos' - Somente apps da categoria Jogos */}
      {currentTab === 'jogos' && (
        <GamesView
          onSelectApp={handleSelectApp}
        />
      )}

      {/* Route: 'apps' - Somente aplicativos que não são jogos */}
      {currentTab === 'apps' && (
        <AppsView
          onSelectApp={handleSelectApp}
        />
      )}

      {/* Route: 'biblioteca' - Apps adquiridos pelo usuário */}
      {currentTab === 'biblioteca' && (
        <UserLibraryView
          onSelectApp={handleSelectApp}
          onExplore={handleExplore}
          onOpenAuth={handleOpenAuth}
        />
      )}

      {/* Route: 'salvos' (ou 'favoritos') - Lista de favoritos / desejos */}
      {(currentTab === 'salvos' || currentTab === 'favoritos') && (
        <SavedAppsView
          onSelectApp={handleSelectApp}
          onExplore={handleExplore}
          onOpenAuth={handleOpenAuth}
        />
      )}

      {/* Route: 'perfil' - Página de perfil do usuário */}
      {currentTab === 'perfil' && (
        <UserProfileView
          onOpenCommission={handleOpenCommission}
          onNavigateToTab={handleSelectTab}
          onOpenAuth={handleOpenAuth}
          onOpenSubmitApp={handleOpenSubmitApp}
        />
      )}

      {/* Route: 'carteira' / 'financeiro' - Carteira do Desenvolvedor com saldo disponível e solicitação de saque */}
      {(currentTab === 'carteira' || currentTab === 'financeiro') && (
        <DeveloperWalletPage
          onNavigateToTab={handleSelectTab}
          onOpenAuth={handleOpenAuth}
        />
      )}

      {/* Route: 'termos' - Termos e Condições de Uso (CDC, Reembolso 7 dias, Conduta) */}
      {currentTab === 'termos' && (
        <TermsOfServiceView
          onBack={handleExplore}
          onNavigateToPrivacy={() => handleSelectTab('privacidade')}
        />
      )}

      {/* Route: 'privacidade' - Política de Privacidade (LGPD, Mercado Pago, Não Venda de Dados) */}
      {currentTab === 'privacidade' && (
        <PrivacyPolicyView
          onBack={handleExplore}
          onNavigateToTerms={() => handleSelectTab('termos')}
        />
      )}

      {/* Fallback para 'hoje' se a aba não for reconhecida */}
      {currentTab !== 'hoje' &&
        currentTab !== 'jogos' &&
        currentTab !== 'apps' &&
        currentTab !== 'biblioteca' &&
        currentTab !== 'salvos' &&
        currentTab !== 'favoritos' &&
        currentTab !== 'perfil' &&
        currentTab !== 'carteira' &&
        currentTab !== 'financeiro' &&
        currentTab !== 'termos' &&
        currentTab !== 'privacidade' && (
          <HomePage
            onSelectApp={handleSelectApp}
            onOpenSubmitApp={handleOpenSubmitApp}
          />
        )}

      {/* App Detail Modal */}
      {selectedApp && (
        <AppDetailModal
          app={selectedApp}
          isOpen={!!selectedApp}
          onClose={handleCloseAppDetail}
          onPlayQuiz={handlePlayQuiz}
        />
      )}

      {/* Interactive In-Platform Quiz Game Modal */}
      <QuizGameModal
        isOpen={isQuizOpen}
        onClose={handleCloseQuiz}
      />

      {/* Community Submission Modal (Maintained at Root Level so tab navigation never unmounts it) */}
      <SubmitAppModal
        isOpen={isSubmitAppOpen}
        onClose={handleCloseSubmitApp}
      />

      {/* Authentication & Role Switcher Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={handleCloseAuth}
        onNavigateToProfile={handleNavigateToProfile}
      />

      {/* 80/20 Platform Commission Configuration Modal */}
      <CommissionConfigModal
        isOpen={isCommissionOpen}
        onClose={handleCloseCommission}
      />
    </MobileAppShell>
  </>
  );
};


export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <DatabaseProvider>
            <PWAProvider>
              <MainContent />
            </PWAProvider>
          </DatabaseProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
