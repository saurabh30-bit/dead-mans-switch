import { adminDb, admin } from '@/lib/firebaseAdmin';

export interface ActivityEntry {
  action: string;
  details: string;
  timestamp: string;
}

export async function logActivity(email: string, action: string, details: string) {
  try {
    const docRef = adminDb.collection('users').doc(email);
    
    const entry: ActivityEntry = {
      action,
      details,
      timestamp: new Date().toISOString()
    };

    // Use FieldValue.arrayUnion to append to the activityLog array
    await docRef.update({
      activityLog: admin.firestore.FieldValue.arrayUnion(entry)
    });
    
  } catch (e) {
    console.error('[ACTIVITY LOG] Error:', e);
  }
}
