"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { auth } from "@/lib/firebase";
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  sendEmailVerification,
  User as FirebaseUser
} from "firebase/auth";

interface User {
  email: string;
  uid: string;
  emailVerified: boolean;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signIn: (email: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  register: (email: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  logOut: () => Promise<void>;
  resendVerification: () => Promise<{ success: boolean; error?: string }>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  signIn: async () => ({ success: false }),
  register: async () => ({ success: false }),
  logOut: async () => {},
  resendVerification: async () => ({ success: false })
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser && firebaseUser.email) {
        setUser({ 
          email: firebaseUser.email, 
          uid: firebaseUser.uid,
          emailVerified: firebaseUser.emailVerified
        });
      } else {
        setUser(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const register = async (email: string, pass: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
      
      // Send Firebase's built-in verification email — this is REAL and goes to the user's inbox
      await sendEmailVerification(userCredential.user);

      // Initialize the user's document in Firestore
      const res = await fetch('/api/db', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          email: userCredential.user.email, 
          action: 'register'
        })
      });
      
      if (!res.ok) {
        const data = await res.json();
        console.error("Failed to initialize user DB record:", data.error);
      }

      return { success: true };
    } catch (error: any) {
      console.error(error);
      let message = error.message || 'Registration failed';
      if (error.code === 'auth/email-already-in-use') message = 'An account with this email already exists.';
      if (error.code === 'auth/weak-password') message = 'Password must be at least 6 characters.';
      if (error.code === 'auth/invalid-email') message = 'Invalid email address.';
      return { success: false, error: message };
    }
  };

  const signIn = async (email: string, pass: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const cred = await signInWithEmailAndPassword(auth, email, pass);
      // Refresh the user state with latest emailVerified status
      setUser({
        email: cred.user.email!,
        uid: cred.user.uid,
        emailVerified: cred.user.emailVerified
      });
      return { success: true };
    } catch (error: any) {
      let message = error.message || 'Invalid credentials';
      if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
        message = 'Invalid email or password.';
      }
      return { success: false, error: message };
    }
  };

  const resendVerification = async (): Promise<{ success: boolean; error?: string }> => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return { success: false, error: 'Not logged in' };
      if (currentUser.emailVerified) return { success: false, error: 'Already verified' };
      await sendEmailVerification(currentUser);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message || 'Failed to send verification email' };
    }
  };

  const logOut = async () => {
    await signOut(auth);
    setUser(null);
    router.push("/");
  };

  return (
    <AuthContext.Provider value={{ user, loading, signIn, register, logOut, resendVerification }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
