import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import localConfig from '../../firebase-applet-config.json';

// Helper to safely get environment variable across Browser (import.meta.env) and Node.js (process.env)
const getEnv = (key: string): string | undefined => {
  try {
    if (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.[key]) {
      return (import.meta as any).env[key];
    }
  } catch {
    // ignore
  }
  try {
    if (typeof process !== 'undefined' && process?.env?.[key]) {
      return process.env[key];
    }
  } catch {
    // ignore
  }
  return undefined;
};

// Resolves Firebase Web / Client configuration prioritizing Vite environment variables (VITE_FIREBASE_*)
// with seamless fallback to bundled firebase-applet-config.json
export const firebaseWebConfig = {
  apiKey: getEnv('VITE_FIREBASE_API_KEY')?.trim() || localConfig.apiKey || '',
  authDomain: getEnv('VITE_FIREBASE_AUTH_DOMAIN')?.trim() || localConfig.authDomain || '',
  projectId: getEnv('VITE_FIREBASE_PROJECT_ID')?.trim() || localConfig.projectId || '',
  storageBucket: getEnv('VITE_FIREBASE_STORAGE_BUCKET')?.trim() || localConfig.storageBucket || '',
  messagingSenderId: getEnv('VITE_FIREBASE_MESSAGING_SENDER_ID')?.trim() || localConfig.messagingSenderId || '',
  appId: getEnv('VITE_FIREBASE_APP_ID')?.trim() || localConfig.appId || '',
  measurementId: getEnv('VITE_FIREBASE_MEASUREMENT_ID')?.trim() || localConfig.measurementId || '',
  firestoreDatabaseId: getEnv('VITE_FIREBASE_DATABASE_ID')?.trim() || localConfig.firestoreDatabaseId || '',
};

// Validate minimum required client config
if (!firebaseWebConfig.apiKey || !firebaseWebConfig.authDomain) {
  console.warn(
    '[Firebase:Client] Configuração de autenticação incompleta. Certifique-se de definir VITE_FIREBASE_API_KEY e VITE_FIREBASE_AUTH_DOMAIN no painel da Netlify.'
  );
}

// Initialize Firebase App
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseWebConfig);

// Initialize Firebase Auth
export const auth = getAuth(app);

// Configure Google Auth Provider
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

// Initialize Firestore with custom database ID from config
export const db = firebaseWebConfig.firestoreDatabaseId
  ? getFirestore(app, firebaseWebConfig.firestoreDatabaseId)
  : getFirestore(app);

export default app;
