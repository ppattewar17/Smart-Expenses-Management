// services/firebaseService.ts
import {
  AuthError,
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  User as FirebaseUser,
  onAuthStateChanged,
  reauthenticateWithCredential,
  signInWithEmailAndPassword,
  signOut,
  updateEmail,
  updatePassword,
  updateProfile
} from 'firebase/auth';
import {
  deleteDoc,
  doc,
  getDoc,
  setDoc,
  updateDoc
} from 'firebase/firestore';
import { auth, db } from '../firebaseConfig';
import { LoginCredentials, RegisterCredentials, User } from '../types';
import { clearUserData, restoreUserDataOnLogin } from './localStorageService';

// ==================== INTERFACES ====================

export interface UpdateProfileData {
  displayName?: string;
  email?: string;
}

export interface ChangePasswordData {
  currentPassword: string;
  newPassword: string;
}

// ==================== AUTHENTICATION ====================

export const registerUser = async (credentials: RegisterCredentials): Promise<User> => {
  try {
    const { email, password, displayName } = credentials;
    
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const firebaseUser = userCredential.user;
    
    if (displayName) {
      await updateProfile(firebaseUser, { displayName });
    }
    
    const userData: User = {
      uid: firebaseUser.uid,
      email: firebaseUser.email!,
      displayName: displayName || firebaseUser.displayName || undefined,
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString()
    };
    
    // Save user data in Firestore (users collection)
    await setDoc(doc(db, 'users', firebaseUser.uid), userData, { merge: true });
    
    return userData;
  } catch (error) {
    console.error('Registration error:', error);
    throw error;
  }
};

export const loginUser = async (credentials: LoginCredentials): Promise<User> => {
  try {
    const { email, password } = credentials;
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const firebaseUser = userCredential.user;
    
    const userDocRef = doc(db, 'users', firebaseUser.uid);
    const userDoc = await getDoc(userDocRef);

    let userData: User;

    if (userDoc.exists()) {
      const data = userDoc.data() as Partial<User>;
      await updateDoc(userDocRef, { lastLoginAt: new Date().toISOString() });
      userData = {
        uid: firebaseUser.uid,
        email: firebaseUser.email!,
        displayName: data.displayName || firebaseUser.displayName || undefined,
        photoURL: data.photoURL,
        createdAt: data.createdAt,
        lastLoginAt: new Date().toISOString(),
      };
    } else {
      userData = {
        uid: firebaseUser.uid,
        email: firebaseUser.email!,
        displayName: firebaseUser.displayName || undefined,
        createdAt: new Date().toISOString(),
        lastLoginAt: new Date().toISOString()
      };
      await setDoc(userDocRef, userData, { merge: true });
    }

    // Restore user data from encrypted local storage (for app reinstall scenario)
    await restoreUserDataOnLogin(firebaseUser.uid, { email, password });
    
    return userData;
  } catch (error) {
    console.error('Login error:', error);
    throw error;
  }
};

export const logoutUser = async (): Promise<void> => {
  try {
    await signOut(auth);
    console.log('User logged out successfully');
  } catch (error) {
    console.error('Error logging out:', error);
    throw error;
  }
};

export const clearAuthState = async (): Promise<void> => {
  try {
    await signOut(auth);
    // Clear any cached auth data
    console.log('Auth state cleared');
  } catch (error) {
    console.error('Error clearing auth state:', error);
    throw error;
  }
};

export const getCurrentUser = (): FirebaseUser | null => {
  return auth.currentUser;
};

export const subscribeToAuthState = (callback: (user: User | null) => void): (() => void) => {
  return onAuthStateChanged(auth, (firebaseUser) => {
    if (firebaseUser) {
      const userData: User = {
        uid: firebaseUser.uid,
        email: firebaseUser.email!,
        displayName: firebaseUser.displayName || undefined,
        photoURL: firebaseUser.photoURL || undefined
      };
      callback(userData);
    } else {
      callback(null);
    }
  });
};

export const getAuthErrorMessage = (error: AuthError): string => {
  switch (error.code) {
    case 'auth/user-not-found':
      return 'No account found with this email address.';
    case 'auth/wrong-password':
      return 'Incorrect password. Please try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please try again later.';
    case 'auth/requires-recent-login':
      return 'This operation requires recent authentication. Please log in again.';
    case 'auth/email-already-exists':
      return 'The email address is already in use by another account.';
    case 'auth/invalid-password':
      return 'The password is invalid or the user does not have a password.';
    default:
      return error.message || 'An error occurred. Please try again.';
  }
};

// ==================== ACCOUNT MANAGEMENT ====================

export const updateUserProfile = async (userData: UpdateProfileData): Promise<void> => {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      throw new Error('No authenticated user');
    }

    if (userData.displayName !== undefined) {
      await updateProfile(currentUser, { 
        displayName: userData.displayName 
      });
    }

    if (userData.email !== undefined && userData.email !== currentUser.email) {
      await updateEmail(currentUser, userData.email);
    }

    // Update user doc in Firestore
    const userDocRef = doc(db, 'users', currentUser.uid);
    await updateDoc(userDocRef, {
      ...userData,
      lastUpdated: new Date().toISOString()
    });

  } catch (error) {
    console.error('Error updating profile:', error);
    throw error;
  }
};

export const changeUserPassword = async (passwordData: ChangePasswordData): Promise<void> => {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser || !currentUser.email) {
      throw new Error('No authenticated user');
    }

    const credential = EmailAuthProvider.credential(
      currentUser.email,
      passwordData.currentPassword
    );
    
    await reauthenticateWithCredential(currentUser, credential);
    await updatePassword(currentUser, passwordData.newPassword);

    // Update user doc in Firestore
    const userDocRef = doc(db, 'users', currentUser.uid);
    await updateDoc(userDocRef, {
      lastUpdated: new Date().toISOString(),
      passwordChanged: new Date().toISOString()
    });

  } catch (error) {
    console.error('Error changing password:', error);
    throw error;
  }
};

export const deleteUserAccount = async (currentPassword: string): Promise<void> => {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser || !currentUser.email) {
      throw new Error('No authenticated user');
    }

    const credential = EmailAuthProvider.credential(
      currentUser.email,
      currentPassword
    );
    
    await reauthenticateWithCredential(currentUser, credential);

    // Note: No need to delete Firestore transactions as we're using local-only storage

    // Delete Firestore user profile (ignore if missing)
    try {
      await deleteDoc(doc(db, 'users', currentUser.uid));
    } catch {}

    // Clear local cached/user data
    await clearUserData(currentUser.uid);

    // Delete Firebase auth user
    await deleteUser(currentUser);

  } catch (error) {
    console.error('Error deleting user account:', error);
    throw error;
  }
};

