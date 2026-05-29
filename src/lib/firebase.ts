import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, connectAuthEmulator } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";

const firebaseConfig = {
  projectId: "gen-lang-client-0785695886",
  appId: "1:304713993749:web:7c13f90f5ffc7e8fd8081c",
  storageBucket: "gen-lang-client-0785695886.firebasestorage.app",
  apiKey: "AIzaSyD3T2iiVeQD-B9nQ4BWyEVad5RYP4MekTY",
  authDomain: "gen-lang-client-0785695886.firebaseapp.com",
  messagingSenderId: "304713993749",
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
export const db = getFirestore(app);

export { doc, getDoc, setDoc, updateDoc, serverTimestamp } from "firebase/firestore";
