import React, { useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { AppProvider, useAppContext } from './hooks/useAppContext';
import Sidebar from './components/Sidebar';
import { Toaster, Button } from './components/UI';
import { ArrowLeft } from 'lucide-react';

import AuthPage from './pages/Auth.tsx';
import OnboardingPage from './pages/Onboarding.tsx';
import DashboardPage from './pages/Dashboard.tsx';
import TransactionsPage from './pages/Transactions.tsx';
import ReportsPage from './pages/Reports.tsx';
import AchievementsPage from './pages/Achievements.tsx';
import ProfilePage from './pages/Profile.tsx';
import SettingsPage from './pages/Settings.tsx';
import BudgetsSettings from './pages/settings/BudgetsSettings.tsx';
import RecurringSettings from './pages/settings/RecurringSettings.tsx';
import GoalsSettings from './pages/settings/GoalsSettings.tsx';
import AppearanceSettings from './pages/settings/AppearanceSettings.tsx';
import DataSettings from './pages/settings/DataSettings.tsx';
import DangerZoneSettings from './pages/settings/DangerZone.tsx';
import GeneralSettings from './pages/settings/GeneralSettings.tsx';

const pageVariants = {
    initial: { opacity: 0, y: 20, scale: 0.98 },
    in: { opacity: 1, y: 0, scale: 1 },
    out: { opacity: 0, y: -20, scale: 0.98 },
};

const pageTransition = {
    type: "spring" as const,
    stiffness: 300,
    damping: 30,
};

const BackgroundMesh = () => (
    <div className="fixed inset-0 z-[-1] overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-accent/20 rounded-full blur-[100px] animate-blob mix-blend-multiply dark:mix-blend-screen opacity-70" />
        <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-purple-500/20 rounded-full blur-[100px] animate-blob animation-delay-2000 mix-blend-multiply dark:mix-blend-screen opacity-70" />
        <div className="absolute bottom-[-20%] left-[20%] w-[500px] h-[500px] bg-pink-500/20 rounded-full blur-[100px] animate-blob animation-delay-4000 mix-blend-multiply dark:mix-blend-screen opacity-70" />
    </div>
);

const App: React.FC = () => (
    <AppProvider>
        <HashRouter>
            <AppContent />
        </HashRouter>
    </AppProvider>
);

const AppContent: React.FC = () => {
    const { theme, accentColour, user, isOnboardingComplete, isLoading } = useAppContext();
    const location = useLocation();

    useEffect(() => {
        document.documentElement.classList.remove('light', 'dark');
        document.documentElement.classList.add(theme);
    }, [theme]);

    useEffect(() => {
        document.documentElement.style.setProperty('--color-accent', accentColour.hsl);
        document.documentElement.style.setProperty('--color-accent-foreground', accentColour.hslForeground);
    }, [accentColour]);

    if (isLoading) {
        return <LoadingSpinner />;
    }

    return (
        <>
            <BackgroundMesh />
            <AnimatePresence mode="wait">
                {!user ? (
                    <Routes location={location} key="auth-routes">
                        <Route path="/auth" element={<AuthPage />} />
                        <Route path="*" element={<Navigate to="/auth" />} />
                    </Routes>
                ) : !isOnboardingComplete ? (
                    <Routes location={location} key="onboarding-routes">
                        <Route path="/onboarding" element={<OnboardingPage />} />
                        <Route path="*" element={<Navigate to="/onboarding" />} />
                    </Routes>
                ) : (
                    <div className="flex h-screen w-full overflow-hidden">
                        <Sidebar />
                        <main className="flex-1 h-full overflow-y-auto overflow-x-hidden p-4 pb-28 lg:p-6 lg:pb-6 no-scrollbar">
                            <AnimatePresence mode="wait">
                                <motion.div
                                    key={location.pathname}
                                    initial="initial"
                                    animate="in"
                                    exit="out"
                                    variants={pageVariants}
                                    transition={pageTransition}
                                    className="mx-auto max-w-7xl h-full"
                                >
                                    <Routes location={location}>
                                        <Route path="/dashboard" element={<DashboardPage />} />
                                        <Route path="/transactions" element={<TransactionsPage />} />
                                        <Route path="/reports" element={<ReportsPage />} />
                                        <Route path="/budgets" element={<BudgetsSettings />} />
                                        <Route path="/goals" element={<GoalsSettings />} />
                                        <Route path="/achievements" element={<AchievementsPage />} />
                                        <Route path="/profile" element={<ProfilePage />} />
                                        <Route path="/settings/*" element={<SettingsLayout />} />
                                        <Route path="/" element={<Navigate to="/dashboard" />} />
                                        <Route path="*" element={<Navigate to="/dashboard" />} />
                                    </Routes>
                                </motion.div>
                            </AnimatePresence>
                        </main>
                    </div>
                )}
            </AnimatePresence>
            <Toaster />
        </>
    );
};

const SettingsLayout: React.FC = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const isSettingsHome = location.pathname === '/settings';

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex items-center gap-4 mb-6">
                {!isSettingsHome && (
                    <Button variant="ghost" size="icon" onClick={() => navigate('/settings')} className="rounded-full">
                        <ArrowLeft className="w-5 h-5" />
                    </Button>
                )}
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
                    <p className="text-muted-foreground">Manage your preferences and data.</p>
                </div>
            </div>
            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
            >
                <Routes>
                    <Route index element={<SettingsPage />} />
                    <Route path="general" element={<GeneralSettings />} />
                    <Route path="recurring" element={<RecurringSettings />} />
                    <Route path="appearance" element={<AppearanceSettings />} />
                    <Route path="data" element={<DataSettings />} />
                    <Route path="danger-zone" element={<DangerZoneSettings />} />
                </Routes>
            </motion.div>
        </div>
    );
};

const LoadingSpinner: React.FC = () => (
    <div className="flex items-center justify-center h-screen bg-background relative overflow-hidden">
        <BackgroundMesh />
        <motion.div
            animate={{ rotate: 360, scale: [1, 1.1, 1] }}
            transition={{
                rotate: { duration: 1.5, repeat: Infinity, ease: "linear" },
                scale: { duration: 1, repeat: Infinity, ease: "easeInOut" }
            }}
            className="w-16 h-16 border-4 border-dashed rounded-full border-accent relative z-10"
        />
    </div>
);

export default App;