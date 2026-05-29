const admin = require('firebase-admin');

// Initialize locally using default application credentials from firebase CLI
admin.initializeApp({
  projectId: 'gen-lang-client-0785695886'
});

async function createDaemonUser() {
  try {
    const userRecord = await admin.auth().createUser({
      email: 'daemon@deadmansswitch.com',
      emailVerified: true,
      password: 'SecureDaemonPassword123!',
      displayName: 'System Daemon',
      disabled: false,
    });
    console.log('Successfully created new user:', userRecord.uid);
  } catch (error) {
    if (error.code === 'auth/email-already-exists') {
      console.log('Daemon user already exists!');
    } else {
      console.error('Error creating new user:', error);
    }
  }
}

createDaemonUser();
