// firebaseConfig.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApp } from 'firebase/app';
import { getReactNativePersistence, initializeAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Your Firebase config (replace with your actual values)
const firebaseConfig = {
   apiKey: "AIzaSyBa6pjLCTtUFmS0HF5_eUZ-4BLLhe3I74M",
  authDomain: "smart-expense-tracker-b11f6.firebaseapp.com",
  databaseURL: "https://smart-expense-tracker-b11f6-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "smart-expense-tracker-b11f6",
  storageBucket: "smart-expense-tracker-b11f6.firebasestorage.app",
  messagingSenderId: "820101046249",
  appId: "1:820101046249:web:7805fb52c18ffbc863f578",
  measurementId: "G-YB0WXEYN9Z"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Auth with React Native persistence (AsyncStorage)
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

// Firestore (used only for user profiles)
export const db = getFirestore(app);

export default app;
