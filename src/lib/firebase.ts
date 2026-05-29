import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, connectAuthEmulator } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";

const firebaseConfig = {
  projectId: "dead-mans-switch-xyz",
  appId: "1:923905290799:web:d6db7e0bb3c97a88c68cda",
  storageBucket: "dead-mans-switch-xyz.firebasestorage.app",
  apiKey: "AIzaSyCJkesB2X-LqPBH8qIi_wLyleqRNpb0ULA",
  authDomain: "dead-mans-switch-xyz.firebaseapp.com",
  messagingSenderId: "923905290799",
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
export const db = getFirestore(app);

export { doc, getDoc, setDoc, updateDoc, serverTimestamp } from "firebase/firestore";
