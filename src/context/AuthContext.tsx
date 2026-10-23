import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User, Developer, UserRole } from '../types';
import { userRepository, developerRepository, subscribeDbChange } from '../db';
import { firebaseAuthService } from '../services/firebaseAuthService';
import { firebaseWebConfig } from '../lib/firebase';
import { User as FirebaseUser } from 'firebase/auth';

export interface AuthErrorDetails {
  code: string;
  message: string;
  friendlyMessage: string;
  actionHint: string;
  domain: string;
  timestamp: string;
}

interface AuthContextType {
  currentUser: User | null;
  firebaseUser: FirebaseUser | null;
  currentDeveloper: Developer | null;
  role: UserRole;
  isAuthenticated: boolean;
  isLoadingAuth: boolean;
  isUser: boolean;
  isDeveloper: boolean;
  isAdmin: boolean;
  authError: string | null;
  authErrorDetails: AuthErrorDetails | null;
  clearAuthError: () => void;
  // Firebase Authentication methods
  loginWithGoogle: () => Promise<void>;
  loginWithGoogleRedirect: () => Promise<void>;
  loginWithEmailPassword: (email: string, pass: string) => Promise<void>;
  registerWithEmailPassword: (
    email: string,
    pass: string,
    name: string,
    role: UserRole,
    companyName?: string
  ) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  updateUserProfile: (data: Partial<User>) => Promise<void>;
  logout: () => Promise<void>;
  // Test user switching for rapid preview / demos
  loginAsTestUser: (userId: string) => void;
  availableTestUsers: User[];
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentDeveloper, setCurrentDeveloper] = useState<Developer | null>(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authErrorDetails, setAuthErrorDetails] = useState<AuthErrorDetails | null>(null);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
    setAuthErrorDetails(null);
  }, []);

  // Sync developer state whenever currentUser changes
  const updateDeveloperState = useCallback((user: User | null) => {
    if (
      user &&
      (user.role === 'developer' ||
        user.role === 'admin' ||
        user.id === 'user-001' ||
        user.id === 'user-admin-001' ||
        user.id === 'user-dev-001' ||
        user.email?.toLowerCase() === 'alexstaelbarros@gmail.com')
    ) {
      // Alex Barros & Carlos Mendes are the creators with official ID 'dev-001'
      const isOfficialCreator =
        user.id === 'user-001' ||
        user.id === 'user-admin-001' ||
        user.id === 'user-dev-001' ||
        user.email?.toLowerCase() === 'alexstaelbarros@gmail.com' ||
        user.role === 'developer' ||
        user.role === 'admin';

      let dev: Developer | undefined;
      if (isOfficialCreator) {
        dev = developerRepository.getById('dev-001');
      }
      if (!dev) {
        dev = developerRepository.getByUserId(user.id);
      }
      if (dev) {
        if (isOfficialCreator) {
          dev.email = 'alexstaelbarros@gmail.com';
          dev.verified = true;
          dev.name = 'Carlos Mendes & Alex Barros';
          dev.companyName = 'Carlos Mendes & Alex Barros (Criador Oficial)';
          dev.payoutInfo = {
            pixKey: 'staelbarros48@gmail.com',
            bankName: dev.payoutInfo?.bankName || 'Nubank',
          };
          developerRepository.save(dev);
        } else if (
          dev.payoutInfo?.pixKey === 'asb178@gmail.com' ||
          dev.payoutInfo?.pixKey === 'alexstaelbarros@gmail.com'
        ) {
          dev.payoutInfo = {
            ...dev.payoutInfo,
            pixKey: 'staelbarros48@gmail.com',
          };
          developerRepository.save(dev);
        }
        setCurrentDeveloper(dev);
      } else {
        // Create an active developer record if not present
        const newDev: Developer = {
          id: isOfficialCreator ? 'dev-001' : `dev-${user.id}`,
          userId: user.id,
          name: isOfficialCreator ? 'Carlos Mendes & Alex Barros' : user.name,
          companyName: isOfficialCreator
            ? 'Carlos Mendes & Alex Barros (Criador Oficial)'
            : `${user.name} Studio`,
          email: user.email || 'alexstaelbarros@gmail.com',
          bio: user.bio || 'Criador oficial e desenvolvedor no marketplace.',
          website: 'https://appstore.dev',
          logoUrl: user.avatarUrl,
          verified: true,
          commissionRateCreator: 0.8,
          commissionRatePlatform: 0.2,
          payoutInfo: { pixKey: 'staelbarros48@gmail.com', bankName: 'Nubank' },
          totalEarnings: 28450.0,
          appsCount: 9,
          joinedDate: user.createdAt,
        };
        developerRepository.save(newDev);
        setCurrentDeveloper(newDev);
      }
    } else {
      setCurrentDeveloper(null);
    }
  }, []);

  const parseAndSetAuthError = useCallback((err: unknown) => {
    console.error('[AuthContext] Erro na autenticação Google:', err);
    const error = err as { code?: string; message?: string };
    const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';
    const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';

    let friendlyMessage = '';
    let actionHint = '';

    switch (error.code) {
      case 'auth/unauthorized-domain':
        friendlyMessage = `Domínio não autorizado: o domínio "${currentHost}" ainda não tem permissão para usar o Firebase Authentication neste projeto.`;
        actionHint = `Acesse o Firebase Console > Authentication > Settings (Configurações) > Authorized domains (Domínios autorizados) e clique em "Adicionar domínio". Digite exatamente: ${currentHost} (sem https:// e sem barras). A propagação pelo Google pode levar de 1 a 3 minutos.`;
        break;
      case 'auth/popup-blocked':
        friendlyMessage = 'A janela pop-up de login foi bloqueada pelo navegador.';
        actionHint = 'Permita pop-ups para este site nas configurações do seu navegador ou clique no botão de redirecionamento abaixo.';
        break;
      case 'auth/popup-closed-by-user':
        friendlyMessage = 'A janela de login com o Google foi fechada antes da conclusão do login.';
        actionHint = 'Clique novamente no botão de login e conclua a seleção da conta Google até o final.';
        break;
      case 'auth/cancelled-popup-request':
        friendlyMessage = 'A requisição de login anterior foi cancelada.';
        actionHint = 'Aguarde 1 segundo e clique novamente para abrir uma nova janela de login.';
        break;
      case 'auth/operation-not-allowed':
        friendlyMessage = 'O provedor de login com o Google não está ativado no Firebase Authentication.';
        actionHint = 'Acesse o Firebase Console > Authentication > Sign-in method > Google e ative a chave "Habilitar".';
        break;
      case 'auth/invalid-api-key':
      case 'auth/api-key-not-valid.':
        friendlyMessage = 'A chave de API Web do Firebase é inválida ou expirou.';
        actionHint = 'Verifique a variável de ambiente VITE_FIREBASE_API_KEY no painel da Netlify. O valor correto está em Firebase Console > Configurações do Projeto > Geral > Web API Key.';
        break;
      case 'auth/network-request-failed':
        friendlyMessage = 'Falha de conexão com a rede ao contatar o Firebase Authentication.';
        actionHint = 'Verifique sua conexão com a internet ou se extensões de bloqueio de anúncios estão impedindo requisições ao Google.';
        break;
      case 'auth/internal-error':
        friendlyMessage = 'Erro interno retornado pelo Firebase Authentication.';
        actionHint = `Verifique se o authDomain (${firebaseWebConfig.authDomain}) está correto e se o Google Cloud OAuth Client ID está devidamente configurado.`;
        break;
      default:
        friendlyMessage = error.message || 'Falha ao autenticar com a Conta Google.';
        actionHint = 'Consulte o diagnóstico técnico abaixo e confirme se as variáveis de ambiente VITE_FIREBASE_* estão devidamente preenchidas no painel da Netlify.';
        break;
    }

    const details: AuthErrorDetails = {
      code: error.code || 'UNKNOWN_ERROR',
      message: error.message || String(err),
      friendlyMessage,
      actionHint,
      domain: currentHost || currentOrigin,
      timestamp: new Date().toLocaleTimeString(),
    };

    setAuthError(`${friendlyMessage} (Código: ${details.code})`);
    setAuthErrorDetails(details);
  }, []);

  // Listen to Firebase Auth state
  useEffect(() => {
    // Check if returning from a redirect login
    firebaseAuthService
      .checkRedirectResult()
      .then((res) => {
        if (res && res.profile) {
          userRepository.save(res.profile);
          userRepository.setCurrentUser(res.profile.id);
          setCurrentUser(res.profile);
          updateDeveloperState(res.profile);
        }
      })
      .catch((err) => {
        console.warn('Redirect login check result:', err);
        parseAndSetAuthError(err);
      });

    const unsubscribe = firebaseAuthService.onAuthStateChange(async (fbUser) => {
      setFirebaseUser(fbUser);
      setIsLoadingAuth(true);

      if (fbUser) {
        try {
          const isAlex =
            fbUser.email?.toLowerCase() === 'alexstaelbarros@gmail.com' ||
            fbUser.uid === 'user-001' ||
            fbUser.uid === 'user-admin-001' ||
            fbUser.uid === 'user-dev-001';

          // Fetch or construct profile
          let profile = await firebaseAuthService.getUserProfile(fbUser.uid);
          if (!profile) {
            profile = {
              id: fbUser.uid,
              name: isAlex
                ? 'Alex Barros'
                : fbUser.displayName || fbUser.email?.split('@')[0] || 'Usuário Google',
              email: fbUser.email || (isAlex ? 'alexstaelbarros@gmail.com' : ''),
              avatarUrl:
                fbUser.photoURL ||
                'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
              role: isAlex ? 'admin' : 'user',
              bio: isAlex
                ? 'Administrador & Criador Oficial permanente no App Store Premium.'
                : 'Membro da App Store Premium via Google Auth',
              country: 'Brasil',
              createdAt: new Date().toISOString(),
            };
            try {
              await firebaseAuthService.updateProfile(fbUser.uid, profile);
            } catch {
              // Ignore local error
            }
          } else if (isAlex && profile.role !== 'admin') {
            profile = {
              ...profile,
              role: 'admin',
              bio: 'Administrador & Criador Oficial permanente no App Store Premium.',
            };
            try {
              await firebaseAuthService.updateProfile(fbUser.uid, { role: 'admin' });
            } catch {
              // Ignore local error
            }
          }
          userRepository.save(profile);
          userRepository.setCurrentUser(profile.id);
          setCurrentUser(profile);
          updateDeveloperState(profile);
        } catch (err) {
          console.error('Error fetching user profile:', err);
        }
      } else {
        // Not authenticated with Firebase: load primary user or stored session
        const localCurrent = userRepository.getCurrentUser() || userRepository.getById('user-001');
        if (localCurrent) {
          if (
            localCurrent.email?.toLowerCase() === 'alexstaelbarros@gmail.com' ||
            localCurrent.id === 'user-001' ||
            localCurrent.id === 'user-admin-001' ||
            localCurrent.id === 'user-dev-001'
          ) {
            localCurrent.role = 'admin';
          }
          userRepository.setCurrentUser(localCurrent.id);
          setCurrentUser(localCurrent);
          updateDeveloperState(localCurrent);
        } else {
          const defaultAdmin = userRepository.getById('user-001');
          if (defaultAdmin) {
            defaultAdmin.role = 'admin';
            userRepository.setCurrentUser(defaultAdmin.id);
            setCurrentUser(defaultAdmin);
            updateDeveloperState(defaultAdmin);
          }
        }
      }
      setIsLoadingAuth(false);
    });

    return () => unsubscribe();
  }, [updateDeveloperState]);

  // Subscribe to DB changes to keep user data fresh
  useEffect(() => {
    const unsubscribe = subscribeDbChange((detail) => {
      if (detail.entity === 'USERS' || detail.entity === 'CURRENT_USER_ID') {
        const u = userRepository.getCurrentUser();
        if (u) {
          setCurrentUser(u);
          updateDeveloperState(u);
        }
      }
    });
    return unsubscribe;
  }, [updateDeveloperState]);

  /**
   * Login with Google Provider
   */
  const loginWithGoogle = async () => {
    clearAuthError();
    try {
      const { profile } = await firebaseAuthService.loginWithGoogle();
      userRepository.save(profile);
      userRepository.setCurrentUser(profile.id);
      setCurrentUser(profile);
      updateDeveloperState(profile);
    } catch (err: unknown) {
      parseAndSetAuthError(err);
      throw err;
    }
  };

  /**
   * Login with Google Provider via full-page redirect (fallback when popups are blocked)
   */
  const loginWithGoogleRedirect = async () => {
    clearAuthError();
    try {
      await firebaseAuthService.loginWithGoogleRedirect();
    } catch (err: unknown) {
      parseAndSetAuthError(err);
      throw err;
    }
  };

  /**
   * Future-proof Email / Password Login
   */
  const loginWithEmailPassword = async (email: string, pass: string) => {
    setAuthError(null);
    try {
      const { profile } = await firebaseAuthService.loginWithEmailPassword(email, pass);
      userRepository.save(profile);
      userRepository.setCurrentUser(profile.id);
      setCurrentUser(profile);
      updateDeveloperState(profile);
    } catch (err: unknown) {
      console.error('Email login error:', err);
      const error = err as { code?: string; message?: string };
      if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
        setAuthError('Email ou senha incorretos.');
      } else if (error.code === 'auth/invalid-email') {
        setAuthError('Formato de email inválido.');
      } else {
        setAuthError(error.message || 'Erro ao realizar login por email.');
      }
      throw err;
    }
  };

  /**
   * Future-proof Email / Password Registration
   */
  const registerWithEmailPassword = async (
    email: string,
    pass: string,
    name: string,
    role: UserRole,
    companyName?: string
  ) => {
    setAuthError(null);
    try {
      const { profile } = await firebaseAuthService.registerWithEmailPassword(
        email,
        pass,
        name,
        role,
        companyName
      );
      userRepository.save(profile);
      userRepository.setCurrentUser(profile.id);
      setCurrentUser(profile);
      updateDeveloperState(profile);
    } catch (err: unknown) {
      console.error('Registration error:', err);
      const error = err as { code?: string; message?: string };
      if (error.code === 'auth/email-already-in-use') {
        setAuthError('Este email já está cadastrado. Faça login ou use outro email.');
      } else if (error.code === 'auth/weak-password') {
        setAuthError('A senha deve ter pelo menos 6 caracteres.');
      } else {
        setAuthError(error.message || 'Erro ao criar conta.');
      }
      throw err;
    }
  };

  /**
   * Password Reset Email
   */
  const sendPasswordReset = async (email: string) => {
    setAuthError(null);
    try {
      await firebaseAuthService.sendPasswordReset(email);
    } catch (err: unknown) {
      console.error('Password reset error:', err);
      const error = err as { code?: string; message?: string };
      if (error.code === 'auth/user-not-found') {
        setAuthError('Nenhuma conta encontrada com este email.');
      } else {
        setAuthError(error.message || 'Erro ao enviar email de recuperação.');
      }
      throw err;
    }
  };

  /**
   * Update Profile
   */
  const updateUserProfile = async (data: Partial<User>) => {
    if (!currentUser) return;
    const updated: User = { ...currentUser, ...data };
    try {
      await firebaseAuthService.updateProfile(currentUser.id, data);
    } catch {
      // Local fallback
    }
    userRepository.save(updated);
    setCurrentUser(updated);
    updateDeveloperState(updated);
  };

  /**
   * Logout
   */
  const logout = async () => {
    try {
      await firebaseAuthService.logout();
    } catch (e) {
      console.warn('Firebase logout error:', e);
    }
    userRepository.clearCurrentUser();
    setCurrentUser(null);
    setCurrentDeveloper(null);
  };

  /**
   * Switch to a Demo / Test User Profile
   */
  const loginAsTestUser = (userId: string) => {
    const user = userRepository.getById(userId);
    if (user) {
      userRepository.setCurrentUser(userId);
      setCurrentUser(user);
      updateDeveloperState(user);
    }
  };

  const availableTestUsers = userRepository.getAll();
  const isOfficialAccount =
    currentUser?.email?.toLowerCase() === 'alexstaelbarros@gmail.com' ||
    currentUser?.id === 'user-001' ||
    currentUser?.id === 'user-admin-001' ||
    currentUser?.id === 'user-dev-001';

  const role: UserRole = isOfficialAccount ? 'admin' : currentUser ? currentUser.role : 'user';

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        firebaseUser,
        currentDeveloper,
        role,
        isAuthenticated: !!currentUser,
        isLoadingAuth,
        isUser: role === 'user' && !isOfficialAccount,
        isDeveloper: role === 'developer' || role === 'admin' || isOfficialAccount,
        isAdmin: role === 'admin' || isOfficialAccount,
        authError,
        authErrorDetails,
        clearAuthError,
        loginWithGoogle,
        loginWithGoogleRedirect,
        loginWithEmailPassword,
        registerWithEmailPassword,
        sendPasswordReset,
        updateUserProfile,
        logout,
        loginAsTestUser,
        availableTestUsers,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
