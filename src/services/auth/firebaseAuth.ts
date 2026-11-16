import { GoogleAuthProvider, OAuthProvider } from 'firebase/auth';
import { auth } from '../firebaseApp';

export { auth };
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

export const appleProvider = new OAuthProvider('apple.com');
appleProvider.addScope('email');
appleProvider.addScope('name');
