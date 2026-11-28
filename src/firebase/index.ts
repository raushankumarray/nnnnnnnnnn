'use client';

import { initializeApp, getApps, getApp, deleteApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  createUserWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { FirebaseApp } from 'firebase/app';
import type { Auth } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';

export type FirebaseServices = {
  firebaseApp: FirebaseApp;
  auth: Auth;
  firestore: Firestore;
};

let cachedServices: FirebaseServices | null = null;
let connectionTested = false;

export function initializeFirebase(): FirebaseServices {
  if (cachedServices) {
    return cachedServices;
  }

  const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const firestore = getFirestore(app, firebaseConfig.firestoreDatabaseId || '(default)');

  cachedServices = {
    firebaseApp: app,
    auth,
    firestore,
  };

  if (typeof window !== 'undefined' && !connectionTested) {
    connectionTested = true;
    getDocFromServer(doc(firestore, 'test', 'connection')).catch((error) => {
      if (error instanceof Error && error.message.includes('the client is offline')) {
        console.error('Please check your Firebase configuration.');
      }
    });
  }

  return cachedServices;
}

/**
 * Helper to initiate Google Sign-In with Popup (falls back to redirect if popup is blocked)
 */
export async function signInWithGoogle() {
  const { auth } = initializeFirebase();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    const result = await signInWithPopup(auth, provider);
    return result.user;
  } catch (error: any) {
    if (
      error?.code === 'auth/popup-blocked' ||
      error?.code === 'auth/cancelled-popup-request'
    ) {
      await signInWithRedirect(auth, provider);
      return null;
    }
    throw error;
  }
}

/**
 * Resolve any pending Google redirect result after returning from OAuth redirect
 */
export async function checkGoogleRedirectResult() {
  const { auth } = initializeFirebase();
  try {
    const result = await getRedirectResult(auth);
    return result?.user || null;
  } catch {
    return null;
  }
}

/**
 * Create a Firebase Auth user from Admin panel using a temporary secondary app instance
 * so existing client auth state is not disturbed.
 */
export async function provisionFirebaseUserAccount(
  email: string,
  password: string,
  fullName: string
) {
  const secondaryAppName = `npb-provision-${Date.now()}`;
  const secondaryApp = initializeApp(firebaseConfig, secondaryAppName);
  try {
    const secondaryAuth = getAuth(secondaryApp);
    const cred = await createUserWithEmailAndPassword(secondaryAuth, email, password);
    if (fullName.trim()) {
      await updateProfile(cred.user, { displayName: fullName.trim() });
    }
    const uid = cred.user.uid;
    await secondaryAuth.signOut();
    return uid;
  } finally {
    await deleteApp(secondaryApp).catch(() => {});
  }
}

export function getFirebaseAuthErrorMessage(error: any): string {
  const code = error?.code || '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please sign in instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password. Please check and try again.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment or reset your password.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in window was closed before completing.';
    case 'auth/unauthorized-domain':
      return 'This domain is not yet authorized in Firebase Authentication settings.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is disabled in Firebase Console. Enable Email/Password under Authentication → Sign-in method, or use Continue with Google.';
    default:
      return error?.message || 'Authentication failed. Please try again.';
  }
}

export * from './provider';
export * from './client-provider';
export * from './firestore/use-collection';
export { useDoc, type UseDocResult } from './firestore/use-doc';
export * from './non-blocking-updates';
export * from './non-blocking-login';
export * from './errors';
export * from './error-emitter';
export { firebaseConfig };
