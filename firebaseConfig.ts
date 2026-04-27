// firebaseConfig.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApp } from 'firebase/app';
import { getReactNativePersistence, initializeAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Your Firebase config (replace with your actual values)
const firebaseConfig = {
  apiKey: "AIzaSyDWPxQCOrj3LQbJbRoxBcyVkTGf9hXm7Wk",
  authDomain: "smart-expense-tracker-df64d.firebaseapp.com",
  databaseURL: "https://smart-expense-tracker-df64d-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "smart-expense-tracker-df64d",
  storageBucket: "smart-expense-tracker-df64d.firebasestorage.app",
  messagingSenderId: "820101046249",
  appId: "1:572020355050:android:d0797fcf053e7ef7214c93",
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
