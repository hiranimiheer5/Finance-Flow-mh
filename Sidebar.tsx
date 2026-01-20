
import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
    LayoutGrid, 
    Receipt, 
    Target, 
    BarChart3, 
    Hexagon, 
    Settings, 
    LogOut, 
    User,
    Menu,
    X,
    ChevronUp
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppContext } from '../hooks/useAppContext';
import Logo from './Logo';

const mainNavItems = [
    { to: '/dashboard', icon: LayoutGrid, label: 'Overview' },
    { to: '/transactions', icon: Receipt, label: 'Transactions' },
    { to: '/budgets', icon: Target, label: 'Budgets' },
    { to: '/reports', icon: BarChart3, label: 'Reports' },
    { to: '/achievements', icon: Hexagon, label: 'Achievements' },
];

const Sidebar: React.FC = () => {
    const { logout, user } = useAppContext();
    const navigate = useNavigate();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isProfileExpanded, setIsProfileExpanded] = useState(false);

    const handleLogout = async () => {
        await logout();
        navigate('/auth');
    };

    const NavItem: React.FC<{ item: typeof mainNavItems[0], onClick?: () => void }> = ({ item, onClick }) => (
        <NavLink
            to={item.to}
            onClick={onClick}
            className={({ isActive }) => `
                relative flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 group
                ${isActive 
                    ? 'text-accent-foreground font-semibold' 
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'}
            `}
        >
            {({ isActive }) => (
                <>
                    {isActive && (
                        <motion.div
                            layoutId="desktop-nav-active"
                            className="absolute inset-0 bg-accent rounded-xl shadow-lg shadow-accent/20"
                            initial={false}
                            transition={{ type: "spring", stiffness: 300, damping: 30 }}
                        />
                    )}
                    <item.icon className={`w-5 h-5 relative z-10 ${isActive ? 'text-accent-foreground' : ''}`} />
                    <span className="relative z-10">{item.label}</span>
                </>
            )}
        </NavLink>
    );

    // Desktop Sidebar Implementation
    const DesktopSidebar = () => (
        <motion.aside 
            initial={{ x: -20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            className="hidden lg:flex flex-col w-72 h-[calc(100vh-2rem)] m-4 rounded-[2rem] border border-border/50 bg-card/50 backdrop-blur-2xl shadow-2xl sticky top-4 overflow-visible z-40"
        >
            {/* Header */}
            <div className="p-8 pb-6">
                <div className="flex items-center gap-3 mb-8">
                    <div className="p-2.5 bg-accent/10 rounded-xl shadow-inner">
                         <Logo className="w-8 h-8 text-accent" />
                    </div>
                    <div>
                        <h1 className="font-bold text-xl tracking-tight leading-none">Finance</h1>
                        <p className="text-xs font-bold text-muted-foreground tracking-[0.2em] uppercase mt-1">Flow</p>
                        <p className="text-[10px] text-muted-foreground mt-1">An app by Miheer Hirani</p>
                    </div>
                </div>

                <div className="space-y-1">
                    {mainNavItems.map(item => (
                        <NavItem key={item.to} item={item} />
                    ))}
                </div>
            </div>

            {/* Footer / Profile */}
            <div className="mt-auto p-4 space-y-2">
                <NavLink
                    to="/settings"
                    className={({ isActive }) => `
                        flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200
                        ${isActive ? 'bg-muted text-foreground font-medium' : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'}
                    `}
                >
                    <Settings className="w-5 h-5" />
                    <span className="relative z-10">Settings</span>
                </NavLink>

                <div className="pt-4 border-t border-border/50">
                    <div className="relative">
                        <button
                            onClick={() => setIsProfileExpanded(!isProfileExpanded)}
                            className="w-full flex items-center gap-3 p-3 rounded-2xl hover:bg-muted/50 transition-colors text-left group border border-transparent hover:border-border/10"
                        >


                            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-accent to-purple-500 p-[2px] shadow-lg shadow-accent/20 group-hover:shadow-accent/40 transition-shadow">
                                <div className="w-full h-full rounded-full bg-card flex items-center justify-center text-foreground">
                                    <span className="font-bold text-xs">{user?.displayName?.[0]?.toUpperCase() || 'U'}</span>
                                </div>
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="font-semibold text-sm truncate text-foreground">{user?.displayName || 'User'}</p>
                                <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                            </div>
                            <ChevronUp className={`w-4 h-4 text-muted-foreground transition-transform duration-300 ${isProfileExpanded ? '' : 'rotate-180'}`} />
                        </button>

                        <AnimatePresence>
                            {isProfileExpanded && (
                                <motion.div
                                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                    className="absolute bottom-full left-0 right-0 mb-3 p-1.5 bg-card/95 backdrop-blur-xl border border-border/50 rounded-2xl shadow-xl space-y-1"
                                >
                                    <NavLink 
                                        to="/profile" 
                                        onClick={() => setIsProfileExpanded(false)}
                                        className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium hover:bg-accent/10 hover:text-accent transition-colors text-foreground"
                                    >
                                        <User className="w-4 h-4" /> Profile
                                    </NavLink>
                                    <button 
                                        onClick={handleLogout} 
                                        className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium text-red-500 hover:bg-red-500/10 transition-colors"
                                    >
                                        <LogOut className="w-4 h-4" /> Sign Out
                                    </button>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>
            </div>
        </motion.aside>
    );

    // Mobile Navigation Implementation
    const MobileNav = () => (
        <>
            {/* Bottom Bar */}
            <div className="lg:hidden fixed bottom-6 left-4 right-4 z-50">
                <nav className="glass-card rounded-[20px] p-2 flex items-center justify-between shadow-2xl shadow-black/20 bg-background/80 backdrop-blur-2xl border border-white/10 dark:border-white/5 ring-1 ring-black/5">
                    {mainNavItems.slice(0, 4).map(item => (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            className={({ isActive }) => `
                                relative flex flex-col items-center justify-center w-14 h-14 rounded-2xl transition-all duration-300
                                ${isActive ? 'text-accent' : 'text-muted-foreground hover:text-foreground'}
                            `}
                        >
                            {({ isActive }) => (
                                <>
                                    {isActive && (
                                        <motion.div
                                            layoutId="mobile-tab-active"
                                            className="absolute inset-2 bg-accent/10 rounded-xl"
                                            initial={false}
                                            transition={{ type: "spring", stiffness: 300, damping: 30 }}
                                        />
                                    )}
                                    <item.icon className="w-6 h-6 z-10" strokeWidth={isActive ? 2.5 : 2} />
                                </>
                            )}
                        </NavLink>
                    ))}
                    
                    <button
                        onClick={() => setIsMobileMenuOpen(true)}
                        className={`
                            relative flex flex-col items-center justify-center w-14 h-14 rounded-2xl transition-all duration-300
                            ${isMobileMenuOpen ? 'text-accent' : 'text-muted-foreground hover:text-foreground'}
                        `}
                    >
                        <Menu className="w-6 h-6" />
                    </button>
                </nav>
            </div>

            {/* Mobile Full Screen Menu */}
            <AnimatePresence>
                {isMobileMenuOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: '100%' }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: '100%' }}
                        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                        className="fixed inset-0 z-[60] lg:hidden bg-background/95 backdrop-blur-3xl flex flex-col p-6"
                    >
                        <div className="flex items-center justify-between mb-8 pt-4">
                             <div className="flex items-center gap-3">
                                <div className="p-2.5 bg-accent/10 rounded-xl">
                                     <Logo className="w-8 h-8 text-accent" />
                                </div>
                                <div>
                                    <span className="font-bold text-xl block leading-none">Menu</span>
                                    <span className="text-xs text-muted-foreground">Finance Flow</span>
                                 <span className="text-[10px] text-muted-foreground">An app by Miheer Hirani</span>
                                </div>
                            </div>
                            <button 
                                onClick={() => setIsMobileMenuOpen(false)}
                                className="p-3 bg-muted/50 rounded-full hover:bg-muted transition-colors"
                            >
                                <X className="w-6 h-6" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto space-y-8 no-scrollbar pb-10">
                            <div className="space-y-3">
                                <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest px-2 mb-2">Navigation</p>
                                {mainNavItems.map(item => (
                                    <NavLink
                                        key={item.to}
                                        to={item.to}
                                        onClick={() => setIsMobileMenuOpen(false)}
                                        className={({ isActive }) => `
                                            flex items-center gap-4 p-4 rounded-2xl border transition-all duration-200
                                            ${isActive 
                                                ? 'bg-accent text-accent-foreground border-accent shadow-lg shadow-accent/20' 
                                                : 'bg-card border-border hover:border-accent/50'}
                                        `}
                                    >
                                        <item.icon className="w-6 h-6" />
                                        <span className="font-medium text-lg">{item.label}</span>
                                    </NavLink>
                                ))}
                            </div>

                            <div className="space-y-3">
                                <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest px-2 mb-2">Account</p>
                                <NavLink
                                    to="/settings"
                                    onClick={() => setIsMobileMenuOpen(false)}
                                    className="flex items-center gap-4 p-4 rounded-2xl bg-card border border-border hover:border-accent/50 transition-all"
                                >
                                    <Settings className="w-6 h-6 text-muted-foreground" />
                                    <span className="font-medium text-lg">Settings</span>
                                </NavLink>
                                 <NavLink
                                    to="/profile"
                                    onClick={() => setIsMobileMenuOpen(false)}
                                    className="flex items-center gap-4 p-4 rounded-2xl bg-card border border-border hover:border-accent/50 transition-all"
                                >
                                    <User className="w-6 h-6 text-muted-foreground" />
                                    <span className="font-medium text-lg">Profile</span>
                                </NavLink>
                            </div>
                        </div>

                        <div className="mt-4">
                            <button 
                                onClick={() => { setIsMobileMenuOpen(false); handleLogout(); }}
                                className="w-full flex items-center justify-center gap-3 p-4 rounded-2xl bg-red-500/10 text-red-500 font-bold hover:bg-red-500/20 transition-all"
                            >
                                <LogOut className="w-5 h-5" /> Sign Out
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );

    return (
        <>
            <DesktopSidebar />
            <MobileNav />
        </>
    );
};

export default Sidebar;
