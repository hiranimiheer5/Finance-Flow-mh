import type * as React from 'react';

export type Theme = 'light' | 'dark';

export interface AccentColour {
  name: string;
  hex: string;
  hsl: string;
  hslForeground: string;
}

export type Currency = 'KSH' | 'TZS' | 'UGX' | 'USD' | 'EUR' | 'GBP' | 'INR' | 'JPY' | 'AUD' | 'NZD' | 'CAD' | 'CNY';
export type BudgetPeriod = 'daily' | 'weekly' | 'monthly' | 'yearly';
export type TransactionType = 'income' | 'expense' | 'transfer';
export type DateFormat = 'MM/DD/YYYY' | 'DD/MM/YYYY' | 'YYYY-MM-DD';

export interface User {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  memberSince: string;
}

export interface Transaction {
  id:string;
  userId: string;
  type: TransactionType;
  description: string;
  amount: number;
  category: string;
  date: string; 
}

export interface Budget {
  id: string;
  userId: string;
  amount: number;
  period: BudgetPeriod;
  name: string;
  category: string;
}

export interface SavingGoal {
  id: string;
  userId: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline?: string;
}

export interface RecurringTransaction {
  id: string;
  userId: string;
  type: TransactionType;
  description: string;
  amount: number;
  category: string;
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
  startDate: string; 
  lastProcessedDate?: string; 
}

export interface UnlockedAchievement {
    id: string;
    date: string; 
}

export interface AchievementCriteriaData {
    user: User | null;
    transactions: Transaction[];
    budgets: Budget[];
    goals: SavingGoal[];
    recurringTransactions: RecurringTransaction[];
    settings: AppSettings | null;
    userStats: UserStats | null;
    unlockedCount: number;
    totalCount: number;
    logins: number; 
    [key: string]: any; 
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  unlocked: boolean;
  unlockedDate?: string;
  category: string;
  criteria: (data: AchievementCriteriaData) => boolean;
  progress?: (data: AchievementCriteriaData) => number; 
}

export interface AppSettings {
  userId: string;
  theme: Theme;
  accentColourName: string;
  currency: Currency;
  defaultTransactionType: TransactionType;
  dateFormat: DateFormat;
}

export interface ToastInfo {
  id: number;
  message: React.ReactNode;
  icon?: React.ReactNode;
  type: 'success' | 'error' | 'info' | 'achievement';
  achievement?: Omit<Achievement, 'criteria' | 'progress'>;
}

export interface BackupData {
    settings: Omit<AppSettings, 'userId'>;
    transactions: Omit<Transaction, 'id' |'userId'>[];
    budgets: Omit<Budget, 'id' |'userId'>[];
    savingGoals: Omit<SavingGoal, 'id' | 'userId'>[];
    recurringTransactions: Omit<RecurringTransaction, 'id' | 'userId'>[];
    unlockedAchievements: UnlockedAchievement[];
}

export interface UserStats {
  userId: string;
  backupsCreated: number;
  reportsGenerated: number;
}
