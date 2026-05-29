import * as admin from 'firebase-admin';

if (!admin.apps.length) {
  try {
    if (process.env.FIREBASE_PRIVATE_KEY) {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: process.env.FIREBASE_PROJECT_ID || 'gen-lang-client-0785695886',
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
        }),
      });
    } else {
      // Provide a dummy initialization during build if keys are missing
      admin.initializeApp({ projectId: 'demo-project' });
    }
  } catch (error) {
    console.error('Firebase Admin initialization error', error);
  }
}

const adminDb = admin.firestore();
export { adminDb, admin };
