import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { API_BASE_URL } from './env';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
export const auth = getAuth(app);

// Disable reCAPTCHA verification in development and pre-stage/staging so test phone numbers work.
// Cannot use NODE_ENV here because Next.js sets NODE_ENV=production for ALL non-dev builds,
// including pre-stage and staging. We use the API URL instead.
const apiUrl = API_BASE_URL;
if (
  process.env.NODE_ENV === 'development' ||
  apiUrl.includes('pre-stage') ||
  apiUrl.includes('staging')
) {
  auth.settings.appVerificationDisabledForTesting = true;
}
