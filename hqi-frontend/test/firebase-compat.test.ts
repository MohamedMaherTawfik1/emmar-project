import { describe, expect, it } from 'vitest';
import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';
import 'firebase/compat/firestore';
import 'firebase/compat/functions';
describe('legacy Firebase compatibility',()=>{
 it('initializes the legacy services without connecting to a backend',async()=>{
  const app=firebase.initializeApp({apiKey:'test',projectId:'dependency-smoke',appId:'test'},'compatibility-smoke');
  try {expect(typeof app.auth().signInWithEmailAndPassword).toBe('function');expect(typeof app.firestore().collection).toBe('function');expect(typeof app.functions().httpsCallable).toBe('function');expect(typeof firebase.firestore.FieldValue.serverTimestamp).toBe('function');} finally {await app.delete();}
 });
});
