
import React, { useMemo, useState } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { Card, ProgressBar, Badge, Input } from '../components/UI';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Trophy, 
    Lock, 
    CheckCircle2, 
    Star, 
    Medal, 
    Crown, 
    Zap,
    Target,
    Rocket,
    Shield,
    Award
} from 'lucide-react';
import { ACHIEVEMENT_CURRENCY_VALUES } from '../constants';
import { formatDate } from '../utils/formatting';
import type { Achievement, AchievementCriteriaData } from '../types';

interface AchievementWithProgress extends Achievement {
    progressValue: number;
    formattedDescription: string;
}

const RankBadge: React.FC<{ percentage: number }> = ({ percentage }) => {
    let rank = { label: "Novice", icon: Star, color: "text-zinc-500", bg: "bg-zinc-500/10", border: "border-zinc-500/20" };
    
    if (percentage >= 100) rank = { label: "Legend", icon: Crown, color: "text-amber-500", bg: "bg-amber-500/10", border: "border-amber-500/50 shadow-amber-500/20" };
    else if (percentage >= 80) rank = { label: "Visionary", icon: Zap, color: "text-purple-500", bg: "bg-purple-500/10", border: "border-purple-500/50 shadow-purple-500/20" };
    else if (percentage >= 60) rank = { label: "Master", icon: Trophy, color: "text-rose-500", bg: "bg-rose-500/10", border: "border-rose-500/50 shadow-rose-500/20" };
    else if (percentage >= 40) rank = { label: "Strategist", icon: Medal, color: "text-blue-500", bg: "bg-blue-500/10", border: "border-blue-500/50" };
    else if (percentage >= 20) rank = { label: "Apprentice", icon: Shield, color: "text-emerald-500", bg: "bg-emerald-500/10", border: "border-emerald-500/50" };

    const Icon = rank.icon;

    return (
        <div className={`flex items-center gap-3 px-4 py-2 rounded-2xl border ${rank.bg} ${rank.border} backdrop-blur-md`}>
            <Icon className={`w-5 h-5 ${rank.color}`} />
            <span className={`font-bold text-sm uppercase tracking-wider ${rank.color}`}>{rank.label}</span>
        </div>
    );
};

const AchievementCard: React.FC<{ ach: AchievementWithProgress; settings: any; index: number }> = ({ ach, settings, index }) => {
    const isUnlocked = ach.unlocked;
    
    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ delay: index * 0.05 }}
            className={`group relative flex flex-col p-5 rounded-3xl border transition-all duration-300 h-full ${
                isUnlocked 
                    ? 'bg-gradient-to-br from-card to-accent/5 border-accent/30 shadow-lg shadow-accent/5 hover:shadow-accent/10 hover:-translate-y-1' 
                    : 'bg-card/50 border-border/50 hover:bg-card/80 opacity-70 hover:opacity-100'
            }`}
        >
            <div className="flex justify-between items-start mb-4">
                <div className={`p-3.5 rounded-2xl transition-all duration-300 ${
                    isUnlocked 
                        ? 'bg-accent text-accent-foreground shadow-lg shadow-accent/20 group-hover:scale-110' 
                        : 'bg-muted text-muted-foreground'
                }`}>
                    <ach.icon className="w-6 h-6" />
                </div>
                {isUnlocked ? (
                    <Badge variant="accent" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 pl-1 pr-2">
                        <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Unlocked
                    </Badge>
                ) : (
                    <Lock className="w-4 h-4 text-muted-foreground/50" />
                )}
            </div>

            <div className="flex-1 space-y-2 mb-4">
                <h3 className={`font-bold text-lg leading-tight ${isUnlocked ? 'text-foreground' : 'text-muted-foreground'}`}>
                    {ach.name}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                    {ach.formattedDescription}
                </p>
            </div>

            <div className="mt-auto pt-4 border-t border-border/50">
                {isUnlocked && ach.unlockedDate ? (
                    <p className="text-xs font-medium text-muted-foreground">
                        Unlocked on <span className="text-foreground">{formatDate(ach.unlockedDate, settings.dateFormat)}</span>
                    </p>
                ) : (
                    <div className="space-y-2">
                        <div className="flex justify-between text-xs font-medium text-muted-foreground">
                            <span>Progress</span>
                            <span>{Math.round(ach.progressValue)}%</span>
                        </div>
                        <ProgressBar value={ach.progressValue} className="h-1.5" />
                    </div>
                )}
            </div>
        </motion.div>
    );
};

const AchievementsPage: React.FC = () => {
    const { achievements, settings, user, transactions, budgets, savingGoals, recurringTransactions, userStats } = useAppContext();
    const [selectedCategory, setSelectedCategory] = useState<string>('All');
    
    if (!settings) return null;

    // Process achievements data
    const processedAchievements = useMemo(() => {
        const dataForCriteria: AchievementCriteriaData = { 
            user, transactions, budgets, goals: savingGoals, recurringTransactions, settings, userStats, 
            unlockedCount: achievements.filter(a => a.unlocked).length, 
            totalCount: achievements.length, logins: 0 
        };

        return achievements.map(ach => {
            let description = ach.description;
            // Replace currency placeholders
            if (ach.id in ACHIEVEMENT_CURRENCY_VALUES) {
                const key = ach.id as keyof typeof ACHIEVEMENT_CURRENCY_VALUES;
                const amount = ACHIEVEMENT_CURRENCY_VALUES[key][settings.currency];
                const formattedAmount = new Intl.NumberFormat('en-GB', { 
                    style: 'currency', currency: settings.currency, maximumFractionDigits: 0 
                }).format(amount);
                description = description.replace('{amount}', formattedAmount);
            }
            return {
                ...ach,
                formattedDescription: description,
                progressValue: ach.unlocked ? 100 : (ach.progress ? ach.progress(dataForCriteria) : 0),
            };
        });
    }, [achievements, settings, user, transactions, budgets, savingGoals, recurringTransactions, userStats]);

    const unlockedCount = processedAchievements.filter(a => a.unlocked).length;
    const totalCount = processedAchievements.length;
    const completionPercentage = (unlockedCount / totalCount) * 100;

    const categories = ['All', 'Getting Started', 'Transaction Milestones', 'Financial Mastery', 'Savings Champion', 'Consistency', 'App Engagement', 'Meta'];

    const filteredAchievements = useMemo(() => {
        if (selectedCategory === 'All') return processedAchievements;
        return processedAchievements.filter(ach => ach.category === selectedCategory);
    }, [selectedCategory, processedAchievements]);

    return (
        <div className="space-y-8 pb-10">
            {/* Hero Header */}
            <div className="relative overflow-hidden rounded-[2.5rem] bg-card border border-border/50 shadow-2xl">
                {/* Dynamic background gradient based on progress */}
                <div 
                    className="absolute inset-0 opacity-10"
                    style={{
                        background: `linear-gradient(90deg, hsl(var(--color-accent)) 0%, transparent 100%)`,
                        width: `${Math.max(completionPercentage, 5)}%`, // Minimum width for visibility
                        transition: 'width 1s ease-out'
                    }} 
                />
                <div className="absolute inset-0 bg-grid-white/[0.02] bg-[size:32px_32px]" />

                <div className="relative z-10 p-8 md:p-10 flex flex-col md:flex-row items-center justify-between gap-8">
                    <div className="space-y-4 text-center md:text-left">
                        <RankBadge percentage={completionPercentage} />
                        <div>
                            <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-2">
                                Your Trophies
                            </h1>
                            <p className="text-lg text-muted-foreground">
                                Track your financial journey and unlock rewards.
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-col items-center gap-4 min-w-[200px]">
                        <div className="relative w-32 h-32 flex items-center justify-center">
                            {/* Circular Progress (Simplified SVG) */}
                            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                                <circle className="text-muted/20 stroke-current" strokeWidth="8" fill="none" r="40" cx="50" cy="50" />
                                <motion.circle 
                                    className="text-accent stroke-current" 
                                    strokeWidth="8" 
                                    strokeLinecap="round" 
                                    fill="none" 
                                    r="40" 
                                    cx="50" 
                                    cy="50" 
                                    initial={{ pathLength: 0 }}
                                    animate={{ pathLength: completionPercentage / 100 }}
                                    transition={{ duration: 1.5, ease: "easeOut" }}
                                    style={{ pathLength: completionPercentage / 100 }} // fallback
                                />
                            </svg>
                            <div className="absolute inset-0 flex flex-col items-center justify-center">
                                <span className="text-3xl font-bold">{Math.round(completionPercentage)}%</span>
                            </div>
                        </div>
                        <div className="text-sm font-medium text-muted-foreground">
                            <span className="text-foreground font-bold">{unlockedCount}</span> of {totalCount} Unlocked
                        </div>
                    </div>
                </div>
            </div>

            {/* Category Filter */}
            <div className="flex overflow-x-auto pb-4 gap-2 no-scrollbar -mx-4 px-4 md:mx-0 md:px-0">
                {categories.map((cat) => (
                    <button
                        key={cat}
                        onClick={() => setSelectedCategory(cat)}
                        className={`
                            relative px-5 py-2.5 rounded-2xl text-sm font-semibold transition-all whitespace-nowrap
                            ${selectedCategory === cat ? 'text-accent-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'}
                        `}
                    >
                        {selectedCategory === cat && (
                            <motion.div
                                layoutId="activeCategory"
                                className="absolute inset-0 bg-accent rounded-2xl shadow-lg shadow-accent/25"
                                transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                            />
                        )}
                        <span className="relative z-10">{cat}</span>
                    </button>
                ))}
            </div>

            {/* Achievements Grid */}
            <motion.div 
                layout
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
            >
                <AnimatePresence mode="popLayout">
                    {filteredAchievements.map((ach, index) => (
                        <AchievementCard 
                            key={ach.id} 
                            ach={ach} 
                            settings={settings} 
                            index={index % 10} // Stagger batch
                        />
                    ))}
                </AnimatePresence>
            </motion.div>
            
            {filteredAchievements.length === 0 && (
                <div className="text-center py-20 opacity-50">
                    <Trophy className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                    <p className="text-lg">No achievements found in this category.</p>
                </div>
            )}
        </div>
    );
};

export default React.memo(AchievementsPage);
