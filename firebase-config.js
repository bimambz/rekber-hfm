import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  addDoc,
  updateDoc,
  collection,
  query,
  where,
  orderBy,
  serverTimestamp,
  onSnapshot,
  getDocs,
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

/*
  WAJIB DIGANTI DENGAN CONFIG FIREBASE KAMU.
  Firebase Console > Project Settings > General > Your apps > SDK setup and configuration.
*/
const firebaseConfig = {
  apiKey: "AIzaSyCKRZisx_9t7bB7INjxpoeO1WjcYZmlyMk",
  authDomain: "rekber-chat.firebaseapp.com",
  projectId: "rekber-chat",
  storageBucket: "rekber-chat.firebasestorage.app",
  messagingSenderId: "765767491911",
  appId: "1:765767491911:web:a8ca1b2cb7f99a0271ac62",
  measurementId: "G-66Q5R95D4J",
};

export const ADMIN_EMAIL = "bimahardiman11@emailkamu.com";

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  doc,
  setDoc,
  getDoc,
  addDoc,
  updateDoc,
  collection,
  query,
  where,
  orderBy,
  serverTimestamp,
  onSnapshot,
  getDocs,
};
