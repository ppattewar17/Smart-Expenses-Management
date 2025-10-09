// types/index.ts
export type TransactionType = 'debit' | 'credit';
export type CategoryType = 'Food' | 'Transport' | 'Shopping' | 'ATM/Cash' | 'Others';
export type PaymentMethodType = 'UPI' | 'Bank' | 'Card' | 'Cash';

export interface Transaction {
  id?: string;
  userId: string;
  amount: number;
  type: TransactionType;
  merchant: string;
  category: CategoryType;
  date: string;
  paymentMethod: PaymentMethodType;
  rawSMS: string;
  confidence: number;
  timestamp?: Date;
  createdAt?: string;
}

export interface ParsedTransaction {
  amount: number;
  type: TransactionType;
  merchant: string;
  category: CategoryType;
  date: string;
  paymentMethod: PaymentMethodType;
  rawSMS: string;
  confidence: number;
  timestamp?: Date;
  
  // Privacy-safe fields
  smsHash?: string;       // Hash for duplicate detection
  smsPattern?: string;    // Masked SMS pattern for storage
}

// Authentication Types
export interface User {
  uid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  createdAt?: string;
  lastLoginAt?: string;
}

export interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  email: string;
  password: string;
  confirmPassword: string;
  displayName?: string;
}
