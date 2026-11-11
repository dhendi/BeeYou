import { getAuth, GoogleAuthProvider, OAuthProvider } from 'firebase/auth';
import { app } from '../firebaseSync';

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

export const appleProvider = new OAuthProvider('apple.com');
appleProvider.addScope('email');
appleProvider.addScope('name');
