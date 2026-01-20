import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import type { User, AppSettings, Transaction, Budget, SavingGoal, Achievement, ToastInfo, AccentColour, RecurringTransaction, BackupData, UnlockedAchievement, UserStats, AchievementCriteriaData, Theme } from '../types';
import { ACCENT_COLOURS, ACHIEVEMENT_LIST } from '../constants';
import * as db from '../utils/db';
import { getBudgetPeriodRange, parseLocalDate } from '../utils/formatting';
import { auth } from '../utils/firebase';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut, User as FirebaseUser, createUserWithEmailAndPassword, signInWithEmailAndPassword, reauthenticateWithPopup, reauthenticateWithCredential, EmailAuthProvider, updateProfile, updateEmail } from 'firebase/auth';

interface AppContextType {
  user: User | null;
  login: () => Promise<void>;
  signUp: (email: string, password: string, displayName: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (data: Partial<User>) => Promise<void>;
  reauthenticate: (password?: string) => Promise<void>;
  providerId: string | null;
  isLoading: boolean;

  isOnboardingComplete: boolean;
  completeOnboarding: () => Promise<void>;

  settings: AppSettings | null;
  updateSettings: (newSettings: Partial<Omit<AppSettings, 'userId'>>) => Promise<void>;
  theme: 'light' | 'dark';
  accentColour: AccentColour;

  transactions: Transaction[];
  addTransaction: (tx: Omit<Transaction, 'id'|'userId'>) => Promise<void>;
  updateTransaction: (tx: Transaction) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  setTransactions: (txs: Omit<Transaction, 'id'|'userId'>[]) => Promise<void>;
  
  budgets: Budget[];
  addBudget: (budget: Omit<Budget, 'id'|'userId'>) => Promise<void>;
  updateBudget: (budget: Budget) => Promise<void>;
  deleteBudget: (id: string) => Promise<void>;
  setBudgets: (b: Omit<Budget, 'id'|'userId'>[]) => Promise<void>;
  budgetsWithProgress: (Budget & { spent: number; progress: number; })[];

  savingGoals: SavingGoal[];
  addSavingGoal: (goal: Omit<SavingGoal, 'id'|'userId'|'currentAmount'>) => Promise<void>;
  updateSavingGoal: (goal: SavingGoal) => Promise<void>;
  deleteSavingGoal: (id: string) => Promise<void>;
  setSavingGoals: (g: Omit<SavingGoal, 'id' | 'userId'>[]) => Promise<void>;
  addFundsToGoal: (goalId: string, amount: number) => Promise<void>;
  goalsWithProgress: (SavingGoal & { progress: number; })[];

  recurringTransactions: RecurringTransaction[];
  addRecurringTransaction: (rt: Omit<RecurringTransaction, 'id'|'userId'>) => Promise<void>;
  updateRecurringTransaction: (rt: RecurringTransaction) => Promise<void>;
  deleteRecurringTransaction: (id: string) => Promise<void>;
  setRecurringTransactions: (rts: Omit<RecurringTransaction, 'id' | 'userId'>[]) => Promise<void>;

  restoreData: (data: BackupData) => Promise<void>;
  userStats: UserStats | null;
  updateUserStats: (newStats: Partial<Omit<UserStats, 'userId'>>) => Promise<void>;

  achievements: Achievement[];
  
  addToast: (message: React.ReactNode, type: ToastInfo['type'], options?: Omit<ToastInfo, 'id' | 'message' | 'type'>) => void;
  toasts: ToastInfo[];
  removeToast: (id: number) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authUser, setAuthUser] = useState<FirebaseUser | null>(null);
  const [user, setUser] = useState<User | null>(null);
  
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [transactions, setTransactionsState] = useState<Transaction[]>([]);
  const [budgets, setBudgetsState] = useState<Budget[]>([]);
  const [savingGoals, setSavingGoalsState] = useState<SavingGoal[]>([]);
  const [recurringTransactions, setRecurringTransactionsState] = useState<RecurringTransaction[]>([]);
  const [unlockedAchievements, setUnlockedAchievements] = useState<UnlockedAchievement[]>([]);
  const [isOnboardingComplete, setIsOnboardingComplete] = useState<boolean>(false);
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  
  const [toasts, setToasts] = useState<ToastInfo[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const toastIdCounter = useRef(0);
  const achievementCheckTimeout = useRef<number | null>(null);
  const hasProcessedRecurringRef = useRef(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
        setIsLoading(true);
        if (firebaseUser) {
            setAuthUser(firebaseUser);
            const userDocRef = await db.dbGetUserDoc(firebaseUser.uid);
            if (userDocRef.exists()) {
                setUser(userDocRef.data() as User);
            } else {
                await db.dbCreateUserDoc(firebaseUser);
                const newUserDoc = await db.dbGetUserDoc(firebaseUser.uid);
                if(newUserDoc.exists()){
                  setUser(newUserDoc.data() as User);
                }
            }
        } else {
            setAuthUser(null);
            setUser(null);
            setSettings(null);
            setTransactionsState([]);
            setBudgetsState([]);
            setSavingGoalsState([]);
            setRecurringTransactionsState([]);
            setUnlockedAchievements([]);
            setUserStats(null);
            setIsOnboardingComplete(false);
            setIsLoading(false);
            hasProcessedRecurringRef.current = false;
        }
    });
    return () => {
        unsubscribe();
        if (achievementCheckTimeout.current) clearTimeout(achievementCheckTimeout.current);
    };
  }, []);

  const addToast = useCallback((message: React.ReactNode, type: ToastInfo['type'], options?: Omit<ToastInfo, 'id' | 'message' | 'type'>) => {
    toastIdCounter.current += 1;
    const id = Date.now() + toastIdCounter.current;
    setToasts(prev => [...prev, { id, message, type, ...options }]);
  }, []);

  const updateSettings = useCallback(
    async (newSettings: Partial<Omit<AppSettings, "userId">>) => {
      if (user && settings) {
        const previousSettings = settings;
        const updatedSettings = { ...settings, ...newSettings };
        
        // Optimistic update: Update local state immediately for instant feedback
        setSettings(updatedSettings);

        const { userId, ...settingsData } = updatedSettings;
        try {
            await db.dbUpdateSettings(user.uid, settingsData);
        } catch (error) {
            console.error("Failed to update settings:", error);
            // Revert on failure
            setSettings(previousSettings);
            addToast('Failed to save settings. Please try again.', 'error');
        }
      }
    },
    [user, settings, addToast]
  );
  
  useEffect(() => {
    const loadUserData = async () => {
        if (!user) {
            setIsLoading(false);
            return;
        }
        
        const userId = user.uid;
        const [settingsSnap, dbTransactions, dbBudgets, dbGoals, dbRecurring, achievementsSnap, statsSnap] = await Promise.all([
            db.dbGetSettings(userId),
            db.dbGetTransactions(userId),
            db.dbGetBudgets(userId),
            db.dbGetSavingGoals(userId),
            db.dbGetRecurringTransactions(userId),
            db.dbGetUnlockedAchievements(userId),
            db.dbGetUserStats(userId)
        ]);
        
        if (settingsSnap.exists()) {
            setSettings({ userId, ...settingsSnap.data() } as AppSettings);
            setIsOnboardingComplete(true);
        } else {
            const systemTheme: Theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
            // Default to Orange accent color
            const defaultSettings: Omit<AppSettings, 'userId'> = { theme: systemTheme, accentColourName: 'Orange', currency: 'USD', defaultTransactionType: 'expense', dateFormat: 'DD/MM/YYYY' };
            setSettings({ userId, ...defaultSettings });
            await db.dbUpdateSettings(userId, defaultSettings);
            setIsOnboardingComplete(false);
        }
        
        setTransactionsState(dbTransactions);
        setBudgetsState(dbBudgets);
        setSavingGoalsState(dbGoals);
        setRecurringTransactionsState(dbRecurring);
        setUnlockedAchievements(achievementsSnap.exists() ? achievementsSnap.data().unlocked : []);
        setUserStats(statsSnap.exists() ? { userId, ...statsSnap.data() } as UserStats : { userId, backupsCreated: 0, reportsGenerated: 0 });
        setIsLoading(false);
    };
    if(user) {
      loadUserData();
    }
  }, [user]);

  const achievements = useMemo(() => {
    const unlockedMap = new Map(unlockedAchievements.map(ua => [ua.id, ua.date]));
    return ACHIEVEMENT_LIST.map(ach => {
        const isUnlocked = unlockedMap.has(ach.id);
        return {
            ...ach,
            unlocked: isUnlocked,
            unlockedDate: isUnlocked ? unlockedMap.get(ach.id) : undefined
        };
    });
  }, [unlockedAchievements]);

  const removeToast = useCallback((id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);
  
  const checkAchievements = useCallback(async () => {
    if(!user || isLoading) return;

    const unlockedIds = new Set(unlockedAchievements.map(ua => ua.id));
    const newlyUnlocked: Achievement[] = [];

    const currentData: AchievementCriteriaData = { 
        user: user,
        transactions,
        budgets,
        goals: savingGoals,
        recurringTransactions,
        settings,
        userStats,
        unlockedCount: unlockedIds.size, 
        totalCount: ACHIEVEMENT_LIST.length,
        logins: 1, 
    };

    ACHIEVEMENT_LIST.forEach(ach => {
      if (!unlockedIds.has(ach.id) && ach.criteria(currentData)) {
        newlyUnlocked.push({ ...ach, unlocked: true });
      }
    });

    if (newlyUnlocked.length > 0) {
      const newUnlockedData: UnlockedAchievement[] = [
          ...unlockedAchievements,
          ...newlyUnlocked.map(a => ({ id: a.id, date: new Date().toISOString() }))
      ];
      setUnlockedAchievements(newUnlockedData);
      await db.dbSetUnlockedAchievements(user.uid, newUnlockedData);
      
      newlyUnlocked.forEach(ach => {
        addToast(
            `Unlocked: ${ach.name}`,
            'achievement', 
            {
                icon: <ach.icon className="h-6 w-6" />,
                achievement: { ...ach, unlocked: true }
            }
        );
      });
    }
  }, [unlockedAchievements, user, addToast, transactions, budgets, savingGoals, recurringTransactions, settings, userStats, isLoading]);

  const scheduleAchievementCheck = useCallback(() => {
    if (achievementCheckTimeout.current) clearTimeout(achievementCheckTimeout.current);
    achievementCheckTimeout.current = window.setTimeout(() => {
        checkAchievements();
        achievementCheckTimeout.current = null;
    }, 500); 
  }, [checkAchievements]);

  useEffect(() => {
    if (isLoading || !user) return;
    scheduleAchievementCheck();
  }, [transactions, budgets, savingGoals, recurringTransactions, settings, userStats, unlockedAchievements, isLoading, user, scheduleAchievementCheck]);

  const login = async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  };

  const signUp = async (email: string, password: string, displayName: string) => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(userCredential.user, { displayName });
  };

  const signIn = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
  };

  const logout = async () => {
    await signOut(auth);
  };
  
  const reauthenticate = useCallback(async (password?: string) => {
      if (!authUser) throw new Error("No user to reauthenticate");
      const providerId = authUser.providerData[0]?.providerId;
      if (providerId === 'google.com') {
          const provider = new GoogleAuthProvider();
          await reauthenticateWithPopup(authUser, provider);
      } else if (providerId === 'password' && password && authUser.email) {
          const credential = EmailAuthProvider.credential(authUser.email, password);
          await reauthenticateWithCredential(authUser, credential);
      } else {
          throw new Error("Re-authentication method not supported.");
      }
  }, [authUser]);
  
  const updateUser = useCallback(async (data: Partial<User>) => {
      if (user && authUser) {
          const updates: Promise<any>[] = [];
          updates.push(db.dbUpdateUserDoc(user.uid, data));
          if (data.displayName !== undefined && data.displayName !== authUser.displayName) {
              updates.push(updateProfile(authUser, { displayName: data.displayName }));
          }
          if (data.email && data.email !== authUser.email) {
              updates.push(updateEmail(authUser, data.email));
          }
          await Promise.all(updates);
          setUser(prevUser => prevUser ? { ...prevUser, ...data } : null);
          await auth.currentUser?.reload();
          setAuthUser(auth.currentUser);
      }
  }, [user, authUser]);

  const completeOnboarding = useCallback(async () => {
    setIsOnboardingComplete(true);
  }, []);
  
  const addTransaction = useCallback(async (tx: Omit<Transaction, 'id' | 'userId'>) => {
    if (!user) return;
    const newDocRef = await db.dbAddTransaction(user.uid, tx);
    const newTx = { ...tx, id: newDocRef.id, userId: user.uid };
    setTransactionsState(prev => [...prev, newTx]);
  }, [user]);

  const updateTransaction = useCallback(async (tx: Transaction) => {
    if (!user || tx.userId !== user.uid) return;
    setTransactionsState(prev => prev.map(t => t.id === tx.id ? tx : t));
    await db.dbUpdateTransaction(user.uid, tx);
  }, [user]);

  const deleteTransaction = useCallback(async (id: string) => {
    if(!user) return;
    setTransactionsState(prev => prev.filter(tx => tx.id !== id));
    await db.dbDeleteTransaction(user.uid, id);
  }, [user]);
  
  const setTransactions = useCallback(async (txs: Omit<Transaction, 'id'|'userId'>[]) => {
    if (!user) return;
    await db.dbSetTransactions(user.uid, txs);
    setTransactionsState(await db.dbGetTransactions(user.uid));
  }, [user]);
  
  const addBudget = useCallback(async (budget: Omit<Budget, 'id'|'userId'>) => {
    if (!user) return;
    const newDocRef = await db.dbAddBudget(user.uid, budget);
    setBudgetsState(prev => [...prev, { ...budget, id: newDocRef.id, userId: user.uid }]);
  }, [user]);

  const updateBudget = useCallback(async (budget: Budget) => {
    if (!user || budget.userId !== user.uid) return;
    setBudgetsState(prev => prev.map(b => b.id === budget.id ? budget : b));
    await db.dbUpdateBudget(user.uid, budget);
  }, [user]);

  const deleteBudget = useCallback(async (id: string) => {
    if(!user) return;
    setBudgetsState(prev => prev.filter(b => b.id !== id));
    await db.dbDeleteBudget(user.uid, id);
  }, [user]);

  const setBudgets = useCallback(async (b: Omit<Budget, 'id'|'userId'>[]) => {
    if (!user) return;
    await db.dbSetBudgets(user.uid, b);
    setBudgetsState(await db.dbGetBudgets(user.uid));
  }, [user]);

  const addSavingGoal = useCallback(async (goal: Omit<SavingGoal, 'id'|'userId'|'currentAmount'>) => {
    if (!user) return;
    const goalWithAmount = { ...goal, currentAmount: 0 };
    const newDocRef = await db.dbAddSavingGoal(user.uid, goalWithAmount);
    setSavingGoalsState(prev => [...prev, { ...goalWithAmount, id: newDocRef.id, userId: user.uid }]);
  }, [user]);

  const updateSavingGoal = useCallback(async (goal: SavingGoal) => {
    if (!user || goal.userId !== user.uid) return;
    setSavingGoalsState(prev => prev.map(g => g.id === goal.id ? goal : g));
    await db.dbUpdateSavingGoal(user.uid, goal);
  }, [user]);

  const deleteSavingGoal = useCallback(async (id: string) => {
    if(!user) return;
    setSavingGoalsState(prev => prev.filter(g => g.id !== id));
    await db.dbDeleteSavingGoal(user.uid, id);
  }, [user]);

  const setSavingGoals = useCallback(async (g: Omit<SavingGoal, 'id' | 'userId'>[]) => {
    if (!user) return;
    await db.dbSetSavingGoals(user.uid, g);
    setSavingGoalsState(await db.dbGetSavingGoals(user.uid));
  }, [user]);
  
  const addFundsToGoal = useCallback(async (goalId: string, amount: number) => {
    if (!settings || amount <= 0 || !user) return;
    
    // Find goal
    const goalIndex = savingGoals.findIndex(g => g.id === goalId);
    if (goalIndex === -1) return;
    const goal = savingGoals[goalIndex];
    
    // Calculate new state
    const newCurrentAmount = Math.min(goal.currentAmount + amount, goal.targetAmount);
    const updatedGoal = { ...goal, currentAmount: newCurrentAmount };
    
    // Optimistic Update
    setSavingGoalsState(prev => prev.map(g => g.id === goalId ? updatedGoal : g));

    try {
        await db.dbUpdateSavingGoal(user.uid, updatedGoal);
        await addTransaction({
            type: 'transfer',
            description: `Contribution to: ${updatedGoal.name}`,
            amount: amount,
            category: 'Savings Goal',
            date: new Date().toISOString().split('T')[0]
        });
        addToast(`Added funds to ${updatedGoal.name}!`, 'success');
    } catch (e) {
        // Revert on failure could be implemented here by reloading data
        console.error("Failed to update goal funds:", e);
        addToast("Failed to update goal funds.", "error");
    }
  }, [settings, addTransaction, addToast, user, savingGoals]);

  const addRecurringTransaction = useCallback(async (rt: Omit<RecurringTransaction, 'id'|'userId'>) => {
    if (!user) return;
    const newDocRef = await db.dbAddRecurringTransaction(user.uid, rt);
    setRecurringTransactionsState(prev => [...prev, { ...rt, id: newDocRef.id, userId: user.uid }]);
  }, [user]);

  const updateRecurringTransaction = useCallback(async (rt: RecurringTransaction) => {
    if (!user || rt.userId !== user.uid) return;
    setRecurringTransactionsState(prev => prev.map(r => r.id === rt.id ? rt : r));
    await db.dbUpdateRecurringTransaction(user.uid, rt);
  }, [user]);

  const deleteRecurringTransaction = useCallback(async (id: string) => {
    if(!user) return;
    setRecurringTransactionsState(prev => prev.filter(r => r.id !== id));
    await db.dbDeleteRecurringTransaction(user.uid, id);
  }, [user]);
  
  const setRecurringTransactions = useCallback(async (rts: Omit<RecurringTransaction, 'id' | 'userId'>[]) => {
    if (!user) return;
    await db.dbSetRecurringTransactions(user.uid, rts);
    setRecurringTransactionsState(await db.dbGetRecurringTransactions(user.uid));
  }, [user]);
  
  // Optimized Recurring Transaction Processor
  useEffect(() => {
    if (isLoading || !user || hasProcessedRecurringRef.current || recurringTransactions.length === 0) return;

    const processRecurring = async () => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const transactionsToAdd: Omit<Transaction, 'id' | 'userId'>[] = [];
        const recurringToUpdate: RecurringTransaction[] = [];

        for (const rt of recurringTransactions) {
            let lastProcessed = parseLocalDate(rt.lastProcessedDate || rt.startDate);
            let nextDueDate: Date;
            
            // Calculate initial nextDueDate
            if (!rt.lastProcessedDate) {
                nextDueDate = parseLocalDate(rt.startDate);
            } else {
                nextDueDate = new Date(lastProcessed);
                 switch (rt.frequency) {
                    case 'daily': nextDueDate.setDate(nextDueDate.getDate() + 1); break;
                    case 'weekly': nextDueDate.setDate(nextDueDate.getDate() + 7); break;
                    case 'monthly': nextDueDate.setMonth(nextDueDate.getMonth() + 1); break;
                    case 'yearly': nextDueDate.setFullYear(nextDueDate.getFullYear() + 1); break;
                }
            }

            let latestProcessedDateForThisItem: Date | null = null;
            
            // Generate all pending transactions
            while (nextDueDate <= today) {
                transactionsToAdd.push({
                    type: rt.type,
                    description: `(Recurring) ${rt.description}`,
                    amount: rt.amount,
                    category: rt.category,
                    date: nextDueDate.toISOString().split('T')[0],
                });
                latestProcessedDateForThisItem = new Date(nextDueDate);
                
                // Advance date
                switch (rt.frequency) {
                    case 'daily': nextDueDate.setDate(nextDueDate.getDate() + 1); break;
                    case 'weekly': nextDueDate.setDate(nextDueDate.getDate() + 7); break;
                    case 'monthly': nextDueDate.setMonth(nextDueDate.getMonth() + 1); break;
                    case 'yearly': nextDueDate.setFullYear(nextDueDate.getFullYear() + 1); break;
                }
            }

            if (latestProcessedDateForThisItem) {
                const newLastProcessedDate = latestProcessedDateForThisItem.toISOString().split('T')[0];
                if (rt.lastProcessedDate !== newLastProcessedDate) {
                     recurringToUpdate.push({ ...rt, lastProcessedDate: newLastProcessedDate });
                }
            }
        }

        if (transactionsToAdd.length > 0) {
            await Promise.all(transactionsToAdd.map(tx => addTransaction(tx)));
            await Promise.all(recurringToUpdate.map(rt => updateRecurringTransaction(rt)));
            addToast(`${transactionsToAdd.length} recurring item(s) processed.`, 'info');
        }
        hasProcessedRecurringRef.current = true;
    };

    const timer = setTimeout(() => {
        processRecurring();
    }, 1000);

    return () => clearTimeout(timer);
  }, [isLoading, user, recurringTransactions, addTransaction, updateRecurringTransaction, addToast]);
  
  const restoreData = useCallback(async (data: BackupData) => {
    if (!user) throw new Error("User not found.");
    setToasts([]); 
    await updateSettings(data.settings);
    await Promise.all([
      setTransactions(data.transactions),
      setBudgets(data.budgets),
      setSavingGoals(data.savingGoals),
      setRecurringTransactions(data.recurringTransactions),
      db.dbSetUnlockedAchievements(user.uid, data.unlockedAchievements || []),
    ]);
    setUnlockedAchievements(data.unlockedAchievements || []);
  }, [user, updateSettings, setTransactions, setBudgets, setSavingGoals, setRecurringTransactions]);

  const updateUserStats = useCallback(async (statsToIncrement: Partial<Omit<UserStats, 'userId'>>) => {
    if (!user) return;
    const baseStats = userStats || { userId: user.uid, backupsCreated: 0, reportsGenerated: 0 };
    const updatedStats: UserStats = { ...baseStats };
    if (statsToIncrement.backupsCreated) updatedStats.backupsCreated += statsToIncrement.backupsCreated;
    if (statsToIncrement.reportsGenerated) updatedStats.reportsGenerated += statsToIncrement.reportsGenerated;
    const { userId, ...statsData } = updatedStats;
    await db.dbSetUserStats(userId, statsData);
    setUserStats(updatedStats);
  }, [user, userStats]);

  const theme: Theme = settings?.theme || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const accentColour = useMemo(() => ACCENT_COLOURS.find(c => c.name === settings?.accentColourName) || ACCENT_COLOURS[0], [settings?.accentColourName]);
  
  const budgetsWithProgress = useMemo(() => {
    if (budgets.length === 0) return [];
    const spentMap = new Map<string, number>();
    budgets.forEach(b => spentMap.set(b.id, 0));
    const budgetRanges = new Map<string, [Date, Date]>(budgets.map(b => [b.id, getBudgetPeriodRange(b.period)]));

    transactions.forEach(tx => {
        if (tx.type === 'expense') {
            const txDate = parseLocalDate(tx.date);
            const txCategory = tx.category.trim().toLowerCase();
            budgets.forEach(b => {
                const bCategory = b.category.trim().toLowerCase();
                const [start, end] = budgetRanges.get(b.id)!;
                if (txDate >= start && txDate <= end && (bCategory === 'general' || bCategory === txCategory)) {
                    spentMap.set(b.id, (spentMap.get(b.id) || 0) + tx.amount);
                }
            });
        }
    });

    return budgets.map(budget => {
        const spent = spentMap.get(budget.id) || 0;
        const progress = budget.amount > 0 ? (spent / budget.amount) * 100 : 0;
        return { ...budget, spent, progress };
    });
  }, [budgets, transactions]);
  
  const goalsWithProgress = useMemo(() => {
    return savingGoals.map(goal => {
        const progress = goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount) * 100 : 0;
        return { ...goal, progress };
    });
  }, [savingGoals]);

  const providerId = authUser?.providerData[0]?.providerId ?? null;

  const value = useMemo(() => ({
    user, login, signUp, signIn, logout, updateUser, reauthenticate, providerId, isLoading,
    isOnboardingComplete, completeOnboarding, settings, updateSettings, theme, accentColour,
    transactions, addTransaction, updateTransaction, deleteTransaction, setTransactions,
    budgets, addBudget, updateBudget, deleteBudget, setBudgets, budgetsWithProgress,
    savingGoals, addSavingGoal, updateSavingGoal, deleteSavingGoal, setSavingGoals, addFundsToGoal,
    goalsWithProgress, recurringTransactions, addRecurringTransaction, updateRecurringTransaction, deleteRecurringTransaction, setRecurringTransactions,
    restoreData, userStats, updateUserStats, achievements, addToast, toasts, removeToast
  }), [
      user, isLoading, isOnboardingComplete, settings, theme, accentColour, 
      transactions, budgets, savingGoals, recurringTransactions, achievements, toasts, userStats,
      budgetsWithProgress, goalsWithProgress, providerId, login, signUp, signIn, logout, updateUser, reauthenticate, completeOnboarding, updateSettings,
      addTransaction, updateTransaction, deleteTransaction, setTransactions, addBudget, updateBudget, deleteBudget, setBudgets,
      addSavingGoal, updateSavingGoal, deleteSavingGoal, setSavingGoals, addFundsToGoal, addRecurringTransaction, updateRecurringTransaction,
      deleteRecurringTransaction, setRecurringTransactions, restoreData, updateUserStats, addToast, removeToast
  ]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useAppContext = (): AppContextType => {
  const context = useContext(AppContext);
  if (context === undefined) throw new Error('useAppContext must be used within an AppProvider');
  return context;
};