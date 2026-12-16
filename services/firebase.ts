import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getAnalytics } from "firebase/analytics";

// --- FIREBASE CONFIGURATION ---
// This configuration is now connected to a live Firebase project.
const firebaseConfig = {
  apiKey: "AIzaSyDFOIayVvGAaj22b_Z1udHTL7vjUgf81kk",
  authDomain: "ampcgfoundationp-1745235666409.firebaseapp.com",
  projectId: "ampcgfoundationp-1745235666409",
  storageBucket: "ampcgfoundationp-1745235666409.appspot.com",
  messagingSenderId: "828397971797",
  appId: "1:828397971797:web:301ddce645f9929d4d67dc",
  measurementId: "G-E7L0TY7EWQ"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Export Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const analytics = getAnalytics(app);
