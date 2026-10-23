import {
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  updateProfile,
  User as FirebaseUser,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  query,
  where,
  getDocs,
  deleteDoc,
} from 'firebase/firestore';
import { auth, googleProvider, db } from '../lib/firebase';
import { User, UserRole, Developer, Favorite, LibraryItem } from '../types';

export const firebaseAuthService = {
  /**
   * Listen to Firebase Auth state changes
   */
  onAuthStateChange(callback: (user: FirebaseUser | null) => void) {
    return onAuthStateChanged(auth, callback);
  },

  /**
   * Fetch Firestore User Profile by UID
   */
  async getUserProfile(uid: string): Promise<User | null> {
    try {
      const userRef = doc(db, 'users', uid);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        return userSnap.data() as User;
      }
      return null;
    } catch (error) {
      console.warn('Error reading user profile from Firestore:', error);
      return null;
    }
  },

  /**
   * Process and synchronize user profile after successful Firebase Auth
   */
  async handleUserPostLogin(fbUser: FirebaseUser): Promise<User> {
    // Check if profile exists in Firestore
    let profile = await this.getUserProfile(fbUser.uid);

    const isAlex = fbUser.email?.toLowerCase() === 'alexstaelbarros@gmail.com';

    if (!profile) {
      // Create new user profile document in Firestore
      profile = {
        id: fbUser.uid,
        name: isAlex ? 'Alex Barros' : (fbUser.displayName || fbUser.email?.split('@')[0] || 'Usuário Google'),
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
        await setDoc(doc(db, 'users', fbUser.uid), profile);
      } catch (err) {
        console.warn('Could not write user profile to Firestore:', err);
      }
    } else {
      // Update avatar or name if newly provided by Google
      const updates: Partial<User> = {};
      if (isAlex && profile.role !== 'admin') {
        updates.role = 'admin';
        updates.bio = 'Administrador & Criador Oficial permanente no App Store Premium.';
      }
      if (fbUser.photoURL && profile.avatarUrl.includes('unsplash')) {
        updates.avatarUrl = fbUser.photoURL;
      }
      if (fbUser.displayName && profile.name === 'Usuário Google') {
        updates.name = fbUser.displayName;
      }
      if (Object.keys(updates).length > 0) {
        try {
          await updateDoc(doc(db, 'users', fbUser.uid), updates);
          profile = { ...profile, ...updates };
        } catch (e) {
          console.warn('Could not update profile:', e);
        }
      }
    }

    return profile;
  },

  /**
   * Login with Google Provider via Firebase Authentication (Popup mode)
   */
  async loginWithGoogle(): Promise<{ firebaseUser: FirebaseUser; profile: User }> {
    if (!auth.app.options.apiKey) {
      throw new Error(
        'Chave de API do Firebase (VITE_FIREBASE_API_KEY) não está configurada no navegador. Cadastre-a no painel da Netlify.'
      );
    }
    const result = await signInWithPopup(auth, googleProvider);
    const fbUser = result.user;
    const profile = await this.handleUserPostLogin(fbUser);
    return { firebaseUser: fbUser, profile };
  },

  /**
   * Login with Google Provider via Firebase Authentication (Redirect mode fallback)
   */
  async loginWithGoogleRedirect(): Promise<void> {
    if (!auth.app.options.apiKey) {
      throw new Error(
        'Chave de API do Firebase (VITE_FIREBASE_API_KEY) não está configurada no navegador. Cadastre-a no painel da Netlify.'
      );
    }
    await signInWithRedirect(auth, googleProvider);
  },

  /**
   * Check redirect result after returning from Google OAuth redirect
   */
  async checkRedirectResult(): Promise<{ firebaseUser: FirebaseUser; profile: User } | null> {
    const result = await getRedirectResult(auth);
    if (result && result.user) {
      const profile = await this.handleUserPostLogin(result.user);
      return { firebaseUser: result.user, profile };
    }
    return null;
  },

  /**
   * Future-proof Login with Email & Password
   */
  async loginWithEmailPassword(email: string, pass: string): Promise<{ firebaseUser: FirebaseUser; profile: User }> {
    const result = await signInWithEmailAndPassword(auth, email, pass);
    const fbUser = result.user;

    let profile = await this.getUserProfile(fbUser.uid);
    if (!profile) {
      profile = {
        id: fbUser.uid,
        name: fbUser.displayName || email.split('@')[0],
        email: fbUser.email || email,
        avatarUrl:
          fbUser.photoURL ||
          'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
        role: 'user',
        bio: 'Membro da App Store Premium',
        country: 'Brasil',
        createdAt: new Date().toISOString(),
      };
      try {
        await setDoc(doc(db, 'users', fbUser.uid), profile);
      } catch (e) {
        console.warn('Error saving profile:', e);
      }
    }

    return { firebaseUser: fbUser, profile };
  },

  /**
   * Future-proof Register with Email & Password
   */
  async registerWithEmailPassword(
    email: string,
    pass: string,
    name: string,
    role: UserRole = 'user',
    companyName?: string
  ): Promise<{ firebaseUser: FirebaseUser; profile: User }> {
    const result = await createUserWithEmailAndPassword(auth, email, pass);
    const fbUser = result.user;

    // Set display name in Firebase Auth
    await updateProfile(fbUser, { displayName: name });

    const profile: User = {
      id: fbUser.uid,
      name,
      email: fbUser.email || email,
      avatarUrl: `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80`,
      role,
      bio: role === 'developer' ? `Criador de ${companyName || name}` : 'Membro da App Store Premium',
      country: 'Brasil',
      createdAt: new Date().toISOString(),
    };

    try {
      await setDoc(doc(db, 'users', fbUser.uid), profile);

      if (role === 'developer') {
        const devDoc: Developer = {
          id: `dev-${fbUser.uid}`,
          userId: fbUser.uid,
          name: profile.name,
          companyName: companyName || `${name} Labs`,
          email: profile.email,
          bio: 'Criador independente na App Store Premium.',
          website: 'https://appstore.dev',
          logoUrl: profile.avatarUrl,
          verified: false,
          commissionRateCreator: 0.8,
          commissionRatePlatform: 0.2,
          payoutInfo: { pixKey: email },
          totalEarnings: 0,
          appsCount: 0,
          joinedDate: new Date().toISOString(),
        };
        await setDoc(doc(db, 'developers', devDoc.id), devDoc);
      }
    } catch (e) {
      console.warn('Error writing user/developer to Firestore:', e);
    }

    return { firebaseUser: fbUser, profile };
  },

  /**
   * Future-proof Password Reset Email
   */
  async sendPasswordReset(email: string): Promise<void> {
    await sendPasswordResetEmail(auth, email);
  },

  /**
   * Update Profile Data in Firestore
   */
  async updateProfile(uid: string, updates: Partial<User>): Promise<void> {
    try {
      const userRef = doc(db, 'users', uid);
      await setDoc(userRef, updates, { merge: true });
    } catch (err) {
      console.warn('Error updating Firestore profile:', err);
      throw err;
    }
  },

  /**
   * Logout from Firebase
   */
  async logout(): Promise<void> {
    await signOut(auth);
  },

  // ===================
  // Favorites Firestore Sync
  // ===================
  async getFavorites(userId: string): Promise<Favorite[]> {
    try {
      const favRef = collection(db, 'favorites');
      const q = query(favRef, where('userId', '==', userId));
      const snap = await getDocs(q);
      return snap.docs.map((d) => d.data() as Favorite);
    } catch (err) {
      console.warn('Error fetching favorites from Firestore:', err);
      return [];
    }
  },

  async addFavorite(userId: string, appId: string): Promise<void> {
    try {
      const id = `${userId}_${appId}`;
      await setDoc(doc(db, 'favorites', id), {
        id,
        userId,
        appId,
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      console.warn('Error saving favorite to Firestore:', err);
    }
  },

  async removeFavorite(userId: string, appId: string): Promise<void> {
    try {
      const id = `${userId}_${appId}`;
      await deleteDoc(doc(db, 'favorites', id));
    } catch (err) {
      console.warn('Error removing favorite from Firestore:', err);
    }
  },

  // ===================
  // Library Firestore Sync
  // ===================
  async getLibrary(userId: string): Promise<LibraryItem[]> {
    try {
      const libRef = collection(db, 'library');
      const q = query(libRef, where('userId', '==', userId));
      const snap = await getDocs(q);
      return snap.docs.map((d) => d.data() as LibraryItem);
    } catch (err) {
      console.warn('Error fetching library from Firestore:', err);
      return [];
    }
  },

  async addToLibrary(userId: string, appId: string, version: string = '1.0.0'): Promise<void> {
    try {
      const id = `${userId}_${appId}`;
      await setDoc(doc(db, 'library', id), {
        id,
        userId,
        appId,
        installedAt: new Date().toISOString(),
        version,
      });
    } catch (err) {
      console.warn('Error saving to library in Firestore:', err);
    }
  },

  async removeFromLibrary(userId: string, appId: string): Promise<void> {
    try {
      const id = `${userId}_${appId}`;
      await deleteDoc(doc(db, 'library', id));
    } catch (err) {
      console.warn('Error removing from library in Firestore:', err);
    }
  },
};
