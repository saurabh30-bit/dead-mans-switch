import { db, doc, updateDoc } from '@/lib/firebase';
import { arrayUnion } from 'firebase/firestore';

export interface ActivityEntry {
  action: string;
  details: string;
  timestamp: string;
}

export async function logActivity(email: string, action: string, details: string) {
  try {
    const docRef = doc(db, 'users', email);
    
    const entry: ActivityEntry = {
      action,
      details,
      timestamp: new Date().toISOString()
    };

    await updateDoc(docRef, {
      activityLog: arrayUnion(entry)
    });
    
  } catch (e) {
    console.error('[ACTIVITY LOG] Error:', e);
  }
}
