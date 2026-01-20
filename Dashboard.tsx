import React, { useMemo } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { Card, CardHeader, CardTitle, CardContent, ProgressBar, Badge, Button } from '../components/UI';
import { TrendingUp, TrendingDown, Wallet, ArrowUpRight, ArrowDownRight, Target, Clock, CalendarDays, ChevronRight } from 'lucide-react';
import { AreaChart, Area, BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, YAxis } from 'recharts';
import { motion } from 'framer-motion';
import { formatCurrency, formatDate, getNextDueDate } from '../utils/formatting';
import type { Currency, DateFormat } from '../types';
import { NavLink } from 'react-router-dom';

const QuickStatCard: React.FC<{ title: string; value: string; icon: any; colorClass: string; trend?: string }> = ({ title, value, icon: Icon, colorClass, trend }) => (
    <Card className="flex flex-col justify-between h-full p-6 hover:shadow-lg transition-shadow duration-300">
        <div className="flex justify-between items-start mb-4">
            <div className={`p-3 rounded-2xl ${colorClass} bg-opacity-10 text-opacity-100`}>
                <Icon className={`w-6 h-6 ${colorClass.replace('bg-', 'text-')}`} />
            </div>
            {trend && (
                <Badge variant={trend === 'up' ? 'success' : 'danger'} className="gap-1">
                    {trend === 'up' ? <TrendingUp className="w-3 h-3"/> : <TrendingDown className="w-3 h-3"/>}
                    2.5%
                </Badge>
            )}
        </div>
        <div>
            <p className="text-sm font-medium text-muted-foreground mb-1">{title}</p>
            <h3 className="text-2xl font-bold tracking-tight text-foreground">{value}</h3>
        </div>
    </Card>
);

const TransactionRow: React.FC<{ tx: any; currency: string; dateFormat: string }> = ({ tx, currency, dateFormat }) => (
    <div className="flex items-center justify-between p-3 -mx-3 rounded-xl hover:bg-muted/50 transition-colors group cursor-default">
        <div className="flex items-center gap-4">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${tx.type === 'income' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'}`}>
                {tx.type === 'income' ? <ArrowUpRight className="w-5 h-5" /> : <ArrowDownRight className="w-5 h-5" />}
            </div>
            <div>
                <p className="font-semibold text-sm group-hover:text-accent transition-colors">{tx.description}</p>
                <p className="text-xs text-muted-foreground">{formatDate(tx.date, dateFormat as DateFormat)} &bull; {tx.category}</p>
            </div>
        </div>
        <span className={`font-mono font-medium text-sm ${tx.type === 'income' ? 'text-emerald-500' : 'text-foreground'}`}>
            {tx.type === 'income' ? '+' : ''}{formatCurrency(tx.amount, currency as Currency)}
        </span>
    </div>
);

const DashboardPage: React.FC = () => {
    const { user, transactions, settings, recurringTransactions, budgetsWithProgress } = useAppContext();
    const currency = (settings?.currency || 'USD') as Currency;
    const dateFormat = (settings?.dateFormat || 'MM/DD/YYYY') as DateFormat;

    const { totalIncome, totalExpense, balance } = useMemo(() => {
        let income = 0, expense = 0;
        transactions.forEach(t => {
            if (t.type === 'income') income += t.amount;
            else expense += t.amount; // Treat 'expense' and 'transfer' as outflow
        });
        return { totalIncome: income, totalExpense: expense, balance: income - expense };
    }, [transactions]);

    const recentTransactions = useMemo(() => {
        return [...transactions]
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
            .slice(0, 5);
    }, [transactions]);

    const chartData = useMemo(() => {
        const last6Months = new Array(6).fill(0).map((_, i) => {
            const d = new Date();
            d.setMonth(d.getMonth() - i);
            return {
                name: d.toLocaleString('default', { month: 'short' }),
                monthKey: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
                income: 0,
                expense: 0
            };
        }).reverse();

        transactions.forEach(t => {
            const tDate = t.date.substring(0, 7); 
            const monthData = last6Months.find(d => d.monthKey === tDate);
            if (monthData) {
                if (t.type === 'income') monthData.income += t.amount;
                else monthData.expense += t.amount; // Treat 'expense' and 'transfer' as outflow
            }
        });
        return last6Months;
    }, [transactions]);

    const greeting = useMemo(() => {
        const hour = new Date().getHours();
        if (hour < 12) return 'Good morning';
        if (hour < 18) return 'Good afternoon';
        return 'Good evening';
    }, []);

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
    };

    const itemVariants = {
        hidden: { y: 20, opacity: 0 },
        visible: { y: 0, opacity: 1, transition: { type: 'spring' as const, stiffness: 300, damping: 25 } }
    };

    return (
        <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-6">
            
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <motion.div variants={itemVariants}>
                    <h2 className="text-muted-foreground font-medium mb-1">{greeting},</h2>
                    <h1 className="text-4xl font-bold tracking-tight text-foreground">{user?.displayName || 'User'}</h1>
                </motion.div>
                <motion.div variants={itemVariants} className="glass px-4 py-2 rounded-full border border-border/50 flex items-center gap-2 text-sm text-muted-foreground">
                    <CalendarDays className="w-4 h-4 text-accent" />
                    {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
                </motion.div>
            </div>

            {/* Main Bento Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 auto-rows-[minmax(180px,auto)]">
                
                {/* Net Worth Card - Large */}
                <motion.div variants={itemVariants} className="md:col-span-2 row-span-2">
                    <Card className="h-full bg-gradient-to-br from-zinc-900 to-black text-white border-0 shadow-2xl relative overflow-hidden dark:from-accent/20 dark:to-background p-8 flex flex-col justify-between group">
                        <div className="absolute top-0 right-0 p-32 bg-accent/30 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none group-hover:bg-accent/40 transition-colors duration-500"></div>
                         <div className="absolute bottom-0 left-0 p-24 bg-purple-500/20 rounded-full blur-3xl -ml-10 -mb-10 pointer-events-none"></div>

                        <div className="relative z-10 space-y-2">
                            <p className="text-zinc-400 font-medium flex items-center gap-2">
                                <Wallet className="w-4 h-4" /> Total Balance
                            </p>
                            <h2 className="text-5xl md:text-6xl font-bold tracking-tight">{formatCurrency(balance, currency)}</h2>
                        </div>

                        <div className="relative z-10 grid grid-cols-2 gap-8 mt-8">
                            <div>
                                <div className="flex items-center gap-2 mb-2">
                                    <div className="p-1.5 bg-emerald-500/20 rounded-lg"><ArrowUpRight className="w-4 h-4 text-emerald-500"/></div>
                                    <span className="text-sm font-medium text-zinc-400">Income</span>
                                </div>
                                <p className="text-2xl font-semibold text-white">{formatCurrency(totalIncome, currency)}</p>
                            </div>
                            <div>
                                <div className="flex items-center gap-2 mb-2">
                                    <div className="p-1.5 bg-rose-500/20 rounded-lg"><ArrowDownRight className="w-4 h-4 text-rose-500"/></div>
                                    <span className="text-sm font-medium text-zinc-400">Expenses</span>
                                </div>
                                <p className="text-2xl font-semibold text-white">{formatCurrency(totalExpense, currency)}</p>
                            </div>
                        </div>
                    </Card>
                </motion.div>

                {/* Quick Stats */}
                <motion.div variants={itemVariants}>
                    <QuickStatCard title="Monthly Income" value={formatCurrency(chartData[chartData.length-1].income, currency)} icon={TrendingUp} colorClass="bg-emerald-500 text-emerald-500" trend="up" />
                </motion.div>
                <motion.div variants={itemVariants}>
                    <QuickStatCard title="Monthly Expense" value={formatCurrency(chartData[chartData.length-1].expense, currency)} icon={TrendingDown} colorClass="bg-rose-500 text-rose-500" trend="down" />
                </motion.div>

                {/* Chart */}
                <motion.div variants={itemVariants} className="md:col-span-2 lg:col-span-2 row-span-1">
                    <Card className="h-full flex flex-col">
                        <CardHeader>
                            <CardTitle>Cash Flow</CardTitle>
                        </CardHeader>
                        <CardContent className="flex-1 min-h-[160px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }} barSize={16}>
                                    <XAxis dataKey="name" fontSize={11} tickLine={false} axisLine={false} stroke="hsl(var(--color-muted-foreground))" dy={10} />
                                    <YAxis fontSize={11} tickLine={false} axisLine={false} stroke="hsl(var(--color-muted-foreground))" tickFormatter={(v) => `${v/1000}k`} />
                                    <Tooltip 
                                        cursor={{ fill: 'hsl(var(--color-muted)/0.3)', radius: 4 }}
                                        contentStyle={{ backgroundColor: 'hsl(var(--color-card))', borderRadius: '12px', border: '1px solid hsl(var(--color-border))', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                                    />
                                    <Bar dataKey="income" fill="hsl(var(--color-accent))" radius={[4, 4, 0, 0]} />
                                    <Bar dataKey="expense" fill="hsl(var(--color-muted))" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </CardContent>
                    </Card>
                </motion.div>

                 {/* Upcoming Bills */}
                <motion.div variants={itemVariants} className="md:col-span-1 lg:col-span-2">
                     <Card className="h-full">
                        <CardHeader className="flex-row items-center justify-between pb-2">
                             <CardTitle className="flex items-center gap-2 text-base"><Clock className="w-4 h-4 text-accent"/> Upcoming Bills</CardTitle>
                             <NavLink to="/settings/recurring" className="text-xs text-accent hover:underline">View All</NavLink>
                        </CardHeader>
                        <CardContent className="space-y-3">
                             {recurringTransactions.length > 0 ? recurringTransactions.slice(0,3).map(rt => {
                                const nextDue = getNextDueDate(rt);
                                return (
                                    <div key={rt.id} className="flex items-center justify-between p-3 rounded-xl bg-muted/40 border border-border/50">
                                        <div className="flex items-center gap-3">
                                            <div className="w-2 h-2 rounded-full bg-rose-500" />
                                            <div>
                                                <p className="font-medium text-sm">{rt.description}</p>
                                                <p className="text-xs text-muted-foreground">Due: {formatDate(nextDue, dateFormat)}</p>
                                            </div>
                                        </div>
                                        <span className="font-mono text-sm font-semibold">{formatCurrency(rt.amount, currency)}</span>
                                    </div>
                                )
                             }) : <p className="text-muted-foreground text-sm text-center py-4">No upcoming bills.</p>}
                        </CardContent>
                    </Card>
                </motion.div>

                {/* Budgets */}
                 <motion.div variants={itemVariants} className="md:col-span-1 lg:col-span-2">
                    <Card className="h-full">
                         <CardHeader className="flex-row items-center justify-between pb-2">
                            <CardTitle className="flex items-center gap-2 text-base"><Target className="w-4 h-4 text-accent"/> Budgets</CardTitle>
                            <NavLink to="/budgets" className="text-xs text-accent hover:underline">Manage</NavLink>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {budgetsWithProgress.length > 0 ? budgetsWithProgress.slice(0, 3).map(b => (
                                <div key={b.id}>
                                    <div className="flex justify-between mb-1.5 text-xs font-medium">
                                        <span>{b.name}</span>
                                        <span className="text-muted-foreground">{formatCurrency(b.spent, currency)} / {formatCurrency(b.amount, currency)}</span>
                                    </div>
                                    <ProgressBar value={b.progress} className="h-2" />
                                </div>
                            )) : <p className="text-muted-foreground text-sm text-center py-4">No budgets set.</p>}
                        </CardContent>
                    </Card>
                </motion.div>

                {/* Recent Transactions */}
                <motion.div variants={itemVariants} className="md:col-span-2 lg:col-span-4">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-4">
                            <CardTitle>Recent Activity</CardTitle>
                            <Button variant="ghost" size="sm" className="text-xs gap-1" onClick={() => window.location.hash = '#/transactions'}>
                                View All <ChevronRight className="w-3 h-3" />
                            </Button>
                        </CardHeader>
                        <CardContent className="px-6 pb-6">
                            <div className="flex flex-col gap-1">
                                {recentTransactions.length > 0 ? (
                                    recentTransactions.map(tx => <TransactionRow key={tx.id} tx={tx} currency={currency} dateFormat={dateFormat} />)
                                ) : (
                                    <div className="text-center py-10 text-muted-foreground text-sm">No transactions yet</div>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </motion.div>
            </div>
        </motion.div>
    );
};

export default React.memo(DashboardPage);