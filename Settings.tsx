
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
    Repeat, 
    Palette, 
    DatabaseZap, 
    AlertTriangle, 
    Settings as SettingsIcon, 
    User, 
    ChevronRight,
    Sparkles,
    ShieldCheck,
    Globe
} from 'lucide-react';
import { useAppContext } from '../hooks/useAppContext';
import { Card } from '../components/UI';

interface SettingItem {
    id: string;
    title: string;
    description: string;
    icon: React.ElementType;
    path: string;
    color: string;
    bgColor: string;
    colSpan?: string;
}

const SettingsPage: React.FC = () => {
    const navigate = useNavigate();
    const { user } = useAppContext();

    const items: SettingItem[] = [
        {
            id: 'profile',
            title: 'My Profile',
            description: user?.email || 'Manage account details',
            icon: User,
            path: '/profile',
            color: 'text-blue-600 dark:text-blue-400',
            bgColor: 'bg-blue-500/10',
            colSpan: 'md:col-span-2'
        },
        {
            id: 'general',
            title: 'General',
            description: 'Currency, date formats & defaults',
            icon: Globe,
            path: '/settings/general',
            color: 'text-sky-600 dark:text-sky-400',
            bgColor: 'bg-sky-500/10'
        },
        {
            id: 'appearance',
            title: 'Appearance',
            description: 'Theme & accent colors',
            icon: Palette,
            path: '/settings/appearance',
            color: 'text-purple-600 dark:text-purple-400',
            bgColor: 'bg-purple-500/10'
        },
        {
            id: 'recurring',
            title: 'Recurring',
            description: 'Subscriptions & automated bills',
            icon: Repeat,
            path: '/settings/recurring',
            color: 'text-emerald-600 dark:text-emerald-400',
            bgColor: 'bg-emerald-500/10'
        },
        {
            id: 'data',
            title: 'Data & Backup',
            description: 'Import, export & encryption',
            icon: DatabaseZap,
            path: '/settings/data',
            color: 'text-amber-600 dark:text-amber-400',
            bgColor: 'bg-amber-500/10'
        },
        {
            id: 'danger',
            title: 'Danger Zone',
            description: 'Reset data or delete account',
            icon: AlertTriangle,
            path: '/settings/danger-zone',
            color: 'text-red-600 dark:text-red-400',
            bgColor: 'bg-red-500/10',
            colSpan: 'md:col-span-2'
        }
    ];

    const container = {
        hidden: { opacity: 0 },
        show: {
            opacity: 1,
            transition: {
                staggerChildren: 0.1
            }
        }
    };

    const itemAnim = {
        hidden: { opacity: 0, y: 20 },
        show: { opacity: 1, y: 0 }
    };

    return (
        <motion.div 
            variants={container}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-8"
        >
            {items.map((item) => (
                <motion.div
                    key={item.id}
                    variants={itemAnim}
                    className={item.colSpan || ''}
                >
                    <button
                        onClick={() => navigate(item.path)}
                        className={`w-full h-full text-left group relative overflow-hidden transition-all duration-300 hover:scale-[1.02] focus:outline-none focus:ring-2 focus:ring-accent rounded-3xl ${
                            item.id === 'danger' 
                                ? 'border border-red-500/20 hover:border-red-500/50 hover:bg-red-500/5' 
                                : 'glass-card border-border/50 hover:border-accent/50 hover:shadow-lg hover:shadow-accent/5'
                        }`}
                    >
                        <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-br from-transparent via-transparent to-${item.color.split('-')[1]}-500/10`} />
                        
                        <div className="relative p-6 flex items-center gap-5">
                            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${item.bgColor} ${item.color} shadow-sm group-hover:scale-110 transition-transform duration-300`}>
                                <item.icon className="w-7 h-7" strokeWidth={2} />
                            </div>
                            
                            <div className="flex-1 min-w-0">
                                <h3 className={`text-lg font-bold tracking-tight mb-1 ${item.id === 'danger' ? 'text-red-600 dark:text-red-400' : 'text-foreground'}`}>
                                    {item.title}
                                </h3>
                                <p className="text-sm text-muted-foreground font-medium truncate">
                                    {item.description}
                                </p>
                            </div>

                            <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 ${item.bgColor} ${item.color}`}>
                                <ChevronRight className="w-5 h-5" />
                            </div>
                        </div>
                    </button>
                </motion.div>
            ))}

            <motion.div variants={itemAnim} className="md:col-span-2 mt-4 text-center">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest opacity-50">
                    Finance Flow v1.0.0
                </p>
            </motion.div>
        </motion.div>
    );
};

export default SettingsPage;
