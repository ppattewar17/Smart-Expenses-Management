// services/localStorageService.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Transaction, User } from '../types';
import CryptoJS from 'crypto-js';

// Storage keys
const TRANSACTIONS_KEY = 'user_transactions';
const USER_STATS_KEY = 'user_stats';
const ENCRYPTED_DATA_KEY = 'encrypted_user_data';

// ==================== ENCRYPTION UTILITIES ====================

const generateKeyFromCredentials = (email: string, password: string): string => {
  // Create a deterministic key from user credentials
  const combined = `${email}:${password}`;
  return CryptoJS.SHA256(combined).toString();
};

const encryptData = (data: any, key: string): string => {
  try {
    const jsonString = JSON.stringify(data);
    return CryptoJS.AES.encrypt(jsonString, key).toString();
  } catch (error) {
    console.error('Error encrypting data:', error);
    throw error;
  }
};

const decryptData = (encryptedData: string, key: string): any => {
  try {
    const bytes = CryptoJS.AES.decrypt(encryptedData, key);
    const decryptedString = bytes.toString(CryptoJS.enc.Utf8);
    return JSON.parse(decryptedString);
  } catch (error) {
    console.error('Error decrypting data:', error);
    return null;
  }
};

const saveEncryptedData = async (userId: string, data: any, credentials: { email: string; password: string }): Promise<void> => {
  try {
    const key = generateKeyFromCredentials(credentials.email, credentials.password);
    const encryptedData = encryptData(data, key);
    await AsyncStorage.setItem(`${ENCRYPTED_DATA_KEY}_${userId}`, encryptedData);
    console.log('Data encrypted and saved locally');
  } catch (error) {
    console.error('Error saving encrypted data:', error);
    throw error;
  }
};

const loadEncryptedData = async (userId: string, credentials: { email: string; password: string }): Promise<any> => {
  try {
    const encryptedData = await AsyncStorage.getItem(`${ENCRYPTED_DATA_KEY}_${userId}`);
    if (!encryptedData) {
      return null;
    }
    
    const key = generateKeyFromCredentials(credentials.email, credentials.password);
    const decryptedData = decryptData(encryptedData, key);
    return decryptedData;
  } catch (error) {
    console.error('Error loading encrypted data:', error);
    return null;
  }
};

// ==================== TRANSACTIONS ====================

export const saveTransaction = async (userId: string, transactionData: Omit<Transaction, 'id' | 'userId'>, credentials?: { email: string; password: string }): Promise<string> => {
  try {
    const transactionId = `txn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const transaction: Transaction = {
      id: transactionId,
      userId,
      ...transactionData,
      timestamp: new Date(),
      createdAt: new Date().toISOString()
    };

    // Save to local storage
    const existingTransactions = await getUserTransactions(userId);
    const updatedTransactions = [transaction, ...existingTransactions];
    await AsyncStorage.setItem(`${TRANSACTIONS_KEY}_${userId}`, JSON.stringify(updatedTransactions));
    
    // Auto-backup to encrypted storage if credentials are provided
    if (credentials) {
      try {
        await backupUserDataEncrypted(userId, credentials);
      } catch (backupError) {
        console.warn('Failed to backup data, but transaction saved locally:', backupError);
      }
    }
    
    console.log('Transaction saved locally with ID: ', transactionId);
    return transactionId;
  } catch (error) {
    console.error('Error saving transaction:', error);
    throw error;
  }
};

export const getUserTransactions = async (userId: string): Promise<Transaction[]> => {
  try {
    const transactionsJson = await AsyncStorage.getItem(`${TRANSACTIONS_KEY}_${userId}`);
    
    if (!transactionsJson) {
      return [];
    }
    
    const transactions: Transaction[] = JSON.parse(transactionsJson);
    
    // Sort by timestamp descending (most recent first)
    return transactions.sort((a, b) => {
      const dateA = new Date(a.timestamp || a.createdAt || 0);
      const dateB = new Date(b.timestamp || b.createdAt || 0);
      return dateB.getTime() - dateA.getTime();
    });
  } catch (error) {
    console.error('Error fetching transactions from local storage:', error);
    return [];
  }
};

export const subscribeToUserTransactions = (userId: string, callback: (transactions: Transaction[]) => void): () => void => {
  // Use local polling for real-time updates
  let isSubscribed = true;
  
  const pollTransactions = async () => {
    if (!isSubscribed) return;
    
    try {
      const transactions = await getUserTransactions(userId);
      callback(transactions);
    } catch (error) {
      console.error('Error polling transactions:', error);
    }
    
    // Poll every 2 seconds
    setTimeout(pollTransactions, 2000);
  };
  
  // Start polling immediately
  pollTransactions();
  
  // Return unsubscribe function
  return () => {
    isSubscribed = false;
  };
};

export const deleteTransaction = async (userId: string, transactionId: string): Promise<void> => {
  try {
    const transactions = await getUserTransactions(userId);
    const updatedTransactions = transactions.filter(t => t.id !== transactionId);
    await AsyncStorage.setItem(`${TRANSACTIONS_KEY}_${userId}`, JSON.stringify(updatedTransactions));
    console.log('Transaction deleted locally');
  } catch (error) {
    console.error('Error deleting transaction:', error);
    throw error;
  }
};

export const updateTransaction = async (userId: string, transactionId: string, updates: Partial<Transaction>): Promise<void> => {
  try {
    const transactions = await getUserTransactions(userId);
    const transactionIndex = transactions.findIndex(t => t.id === transactionId);
    
    if (transactionIndex === -1) {
      throw new Error('Transaction not found');
    }
    
    transactions[transactionIndex] = {
      ...transactions[transactionIndex],
      ...updates,
      id: transactionId, // Ensure ID doesn't change
      userId // Ensure userId doesn't change
    };
    
    await AsyncStorage.setItem(`${TRANSACTIONS_KEY}_${userId}`, JSON.stringify(transactions));
    console.log('Transaction updated locally');
  } catch (error) {
    console.error('Error updating transaction:', error);
    throw error;
  }
};

// ==================== USER STATS ====================

export const getUserStats = async (userId: string) => {
  try {
    const transactions = await getUserTransactions(userId);
    
    const totalTransactions = transactions.length;
    const totalSpent = transactions
      .filter(t => t.type === 'debit')
      .reduce((sum, t) => sum + t.amount, 0);
    const totalReceived = transactions
      .filter(t => t.type === 'credit')
      .reduce((sum, t) => sum + t.amount, 0);

    // Get account creation date from stored user data
    const userDataJson = await AsyncStorage.getItem(`user_data_${userId}`);
    const userData = userDataJson ? JSON.parse(userDataJson) : null;

    return {
      totalTransactions,
      totalSpent,
      totalReceived,
      netBalance: totalReceived - totalSpent,
      accountCreated: userData?.createdAt || new Date().toISOString(),
      lastActivity: userData?.lastLoginAt || new Date().toISOString()
    };
  } catch (error) {
    console.error('Error getting user stats:', error);
    throw error;
  }
};

// ==================== DATA EXPORT ====================

export const exportUserData = async (userId: string) => {
  try {
    const transactions = await getUserTransactions(userId);
    const userDataJson = await AsyncStorage.getItem(`user_data_${userId}`);
    const userData = userDataJson ? JSON.parse(userDataJson) : null;

    return {
      user: userData,
      transactions,
      exportDate: new Date().toISOString(),
      totalRecords: transactions.length
    };
  } catch (error) {
    console.error('Error exporting user data:', error);
    throw error;
  }
};

// ==================== DATA MANAGEMENT ====================

export const clearUserData = async (userId: string): Promise<void> => {
  try {
    // Clear local storage
    await AsyncStorage.removeItem(`${TRANSACTIONS_KEY}_${userId}`);
    await AsyncStorage.removeItem(`${USER_STATS_KEY}_${userId}`);
    await AsyncStorage.removeItem(`user_data_${userId}`);
    await AsyncStorage.removeItem(`${ENCRYPTED_DATA_KEY}_${userId}`);
    console.log('User data cleared from local storage');
  } catch (error) {
    console.error('Error clearing user data:', error);
    throw error;
  }
};

export const saveUserData = async (userId: string, userData: Partial<User>): Promise<void> => {
  try {
    await AsyncStorage.setItem(`user_data_${userId}`, JSON.stringify(userData));
    console.log('User data saved locally');
  } catch (error) {
    console.error('Error saving user data:', error);
    throw error;
  }
};

export const getUserData = async (userId: string): Promise<User | null> => {
  try {
    const userDataJson = await AsyncStorage.getItem(`user_data_${userId}`);
    return userDataJson ? JSON.parse(userDataJson) : null;
  } catch (error) {
    console.error('Error getting user data:', error);
    return null;
  }
};

// ==================== ENCRYPTED DATA PERSISTENCE ====================

export const saveUserDataEncrypted = async (userId: string, userData: any, credentials: { email: string; password: string }): Promise<void> => {
  try {
    await saveEncryptedData(userId, userData, credentials);
  } catch (error) {
    console.error('Error saving encrypted user data:', error);
    throw error;
  }
};

export const loadUserDataEncrypted = async (userId: string, credentials: { email: string; password: string }): Promise<any> => {
  try {
    return await loadEncryptedData(userId, credentials);
  } catch (error) {
    console.error('Error loading encrypted user data:', error);
    return null;
  }
};

export const restoreUserDataOnLogin = async (userId: string, credentials: { email: string; password: string }): Promise<void> => {
  try {
    console.log('Attempting to restore user data on login...');
    
    // Try to load encrypted data
    const encryptedData = await loadEncryptedData(userId, credentials);
    
    if (encryptedData && encryptedData.transactions) {
      // Restore transactions to local storage
      await AsyncStorage.setItem(`${TRANSACTIONS_KEY}_${userId}`, JSON.stringify(encryptedData.transactions));
      console.log(`Restored ${encryptedData.transactions.length} transactions from encrypted storage`);
    }
    
    if (encryptedData && encryptedData.userData) {
      // Restore user data to local storage
      await AsyncStorage.setItem(`user_data_${userId}`, JSON.stringify(encryptedData.userData));
      console.log('Restored user data from encrypted storage');
    }
    
    console.log('User data restoration completed');
  } catch (error) {
    console.error('Error restoring user data on login:', error);
    // Don't throw error to prevent login failure
  }
};

export const backupUserDataEncrypted = async (userId: string, credentials: { email: string; password: string }): Promise<void> => {
  try {
    console.log('Backing up user data to encrypted storage...');
    
    // Get current data
    const transactions = await getUserTransactions(userId);
    const userData = await getUserData(userId);
    
    // Create backup data
    const backupData = {
      transactions,
      userData,
      backupDate: new Date().toISOString(),
      version: '1.0'
    };
    
    // Save encrypted backup
    await saveEncryptedData(userId, backupData, credentials);
    console.log('User data backed up to encrypted storage');
  } catch (error) {
    console.error('Error backing up user data:', error);
    throw error;
  }
};
