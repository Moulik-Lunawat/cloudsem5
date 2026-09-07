import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from "firebase/auth";
import { httpsCallable, type Functions } from "firebase/functions";

import { auth as defaultAuth, functions as defaultFunctions } from "./firebase.js";

export type AuthService = {
  readonly currentUser: User | null;
  onStateChanged(listener: (user: User | null) => void): () => void;
  signIn(): Promise<User>;
  signOut(): Promise<void>;
};

/**
 * UI-independent authentication boundary for the future React application.
 * The callable function creates a profile from Auth data after Google sign-in.
 */
export function createAuthService(auth: Auth, functions: Functions): AuthService {
  const googleProvider = new GoogleAuthProvider();
  const initializeProfile = httpsCallable(functions, "initializeProfile");

  return {
    get currentUser() {
      return auth.currentUser;
    },
    onStateChanged(listener) {
      return onAuthStateChanged(auth, listener);
    },
    async signIn() {
      const result = await signInWithPopup(auth, googleProvider);
      await initializeProfile();
      return result.user;
    },
    signOut: () => signOut(auth),
  };
}

export const authService = createAuthService(defaultAuth, defaultFunctions);
