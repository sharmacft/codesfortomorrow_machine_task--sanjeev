import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

export function createFirestore(projectId: string) {
  const firebase = initializeApp({
    projectId,
    ...(process.env.FIRESTORE_EMULATOR_HOST ? {} : {credential:applicationDefault()})
  });
  return getFirestore(firebase);
}
