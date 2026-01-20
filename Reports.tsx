
import React, { useState, useMemo, useRef } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { Card, CardContent, Button, CardDescription, CardHeader, CardTitle, Badge } from '../components/UI';
import { BarChart as BarChartIcon, LineChart as LineChartIcon, PieChart as PieChartIcon, Download, TrendingUp, TrendingDown, Wallet, Calendar, ArrowRight } from 'lucide-react';
import { BarChart, Bar, AreaChart, Area, PieChart as RechartsPieChart, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Pie, Cell } from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';
import type { BudgetPeriod, Transaction, DateFormat, Currency } from '../types';
import { formatCurrency, formatDate, getBudgetPeriodRange, parseLocalDate } from '../utils/formatting';

declare global {
    interface Window {
        jspdf: any;
        html2canvas: (element: HTMLElement, options?: any) => Promise<HTMLCanvasElement>;
    }
}

type ChartType = 'cashflow' | 'balance' | 'spending';

// --- Custom Tooltip Component ---
const CustomTooltip = ({ active, payload, label, currency }: any) => {
    if (active && payload && payload.length) {
        return (
            <div className="p-3 border shadow-xl bg-card/95 backdrop-blur-md border-border/50 rounded-xl min-w-[150px]">
                <p className="mb-2 text-xs font-bold text-muted-foreground uppercase tracking-wider">{label}</p>
                {payload.map((entry: any, index: number) => (
                    <div key={index} className="flex items-center justify-between gap-4 text-sm mb-1 last:mb-0">
                        <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full shadow-sm" style={{ backgroundColor: entry.color || entry.fill }} />
                            <span className="font-medium text-foreground capitalize">{entry.name}</span>
                        </div>
                        <span className="font-mono font-semibold text-foreground">
                            {formatCurrency(entry.value, currency, { notation: "compact" })}
                        </span>
                    </div>
                ))}
            </div>
        );
    }
    return null;
};

// --- Metric Card Component ---
const MetricCard: React.FC<{ 
    title: string; 
    value: string; 
    icon: React.ElementType; 
    trend?: number; 
    color: string;
    bgColor: string;
}> = ({ title, value, icon: Icon, trend, color, bgColor }) => (
    <Card className="h-full relative overflow-hidden border-border/50 shadow-sm hover:shadow-md transition-all duration-300">
        <CardContent className="p-6 flex flex-col justify-between h-full">
            <div className="flex justify-between items-start">
                <div>
                    <p className="text-sm font-medium text-muted-foreground mb-1">{title}</p>
                    <h3 className="text-2xl font-bold tracking-tight">{value}</h3>
                </div>
                <div className={`p-3 rounded-2xl ${bgColor} ${color}`}>
                    <Icon className="w-5 h-5" />
                </div>
            </div>
            {trend !== undefined ? (
                <div className="mt-4 flex items-center gap-2">
                    <Badge variant={trend >= 0 ? 'success' : 'danger'} className="pl-1 pr-2 py-0.5 text-xs font-bold rounded-lg">
                        {trend >= 0 ? <TrendingUp className="w-3 h-3 mr-1" /> : <TrendingDown className="w-3 h-3 mr-1" />}
                        {Math.abs(trend).toFixed(1)}%
                    </Badge>
                    <span className="text-xs text-muted-foreground font-medium">Savings Rate</span>
                </div>
            ) : (
                <div className="mt-4 h-6" aria-hidden="true" />
            )}
        </CardContent>
    </Card>
);

const PdfReportLayout: React.FC<{
    periodTransactions: Transaction[];
    cashFlowData: any[];
    balanceData: any[];
    spendingData: any[];
    period: BudgetPeriod;
    user: any;
    currency: Currency;
    dateFormat: DateFormat;
    accentColour: string;
}> = ({ periodTransactions, cashFlowData, balanceData, spendingData, period, user, currency, dateFormat, accentColour }) => {
    
    const mutedColor = '#64748b';
    const textColor = '#1e293b';
    const expenseColor = '#ef4444';
    const incomeColor = '#22c55e';
    const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#AF19FF', '#FF4560', '#775DD0'];
    
    const pageStyle: React.CSSProperties = { width: '8.5in', height: '11in', padding: '0.5in', backgroundColor: 'white', color: textColor, fontFamily: 'sans-serif', display: 'flex', flexDirection: 'column', boxSizing: 'border-box' };
    const headerStyle: React.CSSProperties = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: `2px solid ${accentColour}`, paddingBottom: '10px', marginBottom: '20px'};
    const pageTitleStyle: React.CSSProperties = { fontSize: '24pt', fontWeight: 'bold', textTransform: 'capitalize', color: textColor };
    const sectionTitleStyle: React.CSSProperties = { fontSize: '16pt', fontWeight: 'bold', color: textColor, borderBottom: '1px solid #e2e8f0', paddingBottom: '5px', marginBottom: '15px', marginTop: '20px', textAlign: 'center' };
    const tableStyle: React.CSSProperties = { width: '100%', borderCollapse: 'collapse', marginTop: '10px', fontSize: '10pt' };
    const thStyle: React.CSSProperties = { borderBottom: '1px solid #cbd5e1', padding: '8px', backgroundColor: '#f1f5f9', textAlign: 'left', fontWeight: 'bold' };
    const tdStyle: React.CSSProperties = { borderBottom: '1px solid #e2e8f0', padding: '8px', textAlign: 'left' };
    const chartContainerStyle: React.CSSProperties = { width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', flexGrow: 1, marginTop: '20px' };
    const footerStyle: React.CSSProperties = { marginTop: 'auto', paddingTop: '10px', fontSize: '8pt', color: mutedColor, textAlign: 'center', borderTop: '1px solid #e2e8f0'};

    const Page: React.FC<{ children: React.ReactNode; pageNumber: number }> = ({ children, pageNumber }) => (
        <div style={pageStyle}>
            {children}
            <footer style={footerStyle}>Page {pageNumber}</footer>
        </div>
    );

    return (
        <div>
            {/* Page 1: Title & Summary */}
            <Page pageNumber={1}>
                 <header style={headerStyle}>
                    <h1 style={{color: accentColour, fontSize: '28pt', fontWeight: 'bold'}}>Finance Flow</h1>
                    <div style={{textAlign: 'right'}}>
                        <p style={{margin: 0, fontSize: '12pt', fontWeight: 'bold'}}>Financial Report</p>
                        <p style={{margin: 0, color: mutedColor}}>Generated on {formatDate(new Date(), dateFormat)}</p>
                    </div>
                 </header>
                 <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
                    <h2 style={{ fontSize: '32pt', fontWeight: 'bold', textTransform: 'capitalize' }}>{period} Report</h2>
                    <p style={{ fontSize: '16pt' }}>For: <strong>{user?.displayName || 'User'}</strong> ({user?.email})</p>
                    
                    <div style={{ marginTop: '50px', display: 'flex', gap: '40px' }}>
                        <div>
                            <p style={{ fontSize: '10pt', color: mutedColor, textTransform: 'uppercase' }}>Total Income</p>
                            <p style={{ fontSize: '18pt', fontWeight: 'bold', color: incomeColor }}>
                                {formatCurrency(periodTransactions.filter(t => t.type === 'income').reduce((a, b) => a + b.amount, 0), currency)}
                            </p>
                        </div>
                         <div>
                            <p style={{ fontSize: '10pt', color: mutedColor, textTransform: 'uppercase' }}>Total Expense</p>
                            <p style={{ fontSize: '18pt', fontWeight: 'bold', color: expenseColor }}>
                                {formatCurrency(periodTransactions.filter(t => t.type !== 'income').reduce((a, b) => a + b.amount, 0), currency)}
                            </p>
                        </div>
                    </div>
                 </div>
            </Page>
            
            {/* Page 2: Cash Flow & Balance */}
            <Page pageNumber={2}>
                 <header style={headerStyle}><h1 style={pageTitleStyle}>Performance</h1></header>
                 
                 <h2 style={sectionTitleStyle}>Cash Flow (Income vs Expense)</h2>
                 <div style={{...chartContainerStyle, height: '300px'}}>
                    {cashFlowData.length > 0 ? (
                        <BarChart width={700} height={300} data={cashFlowData}>
                            <XAxis dataKey="name" fontSize={10} />
                            <YAxis fontSize={10} />
                            <Bar dataKey="income" fill={incomeColor} name="Income" />
                            <Bar dataKey="expense" fill={expenseColor} name="Expense" />
                        </BarChart>
                    ) : <p>No data available.</p>}
                </div>

                <h2 style={sectionTitleStyle}>Net Worth Trend</h2>
                <div style={{...chartContainerStyle, height: '300px'}}>
                     <AreaChart width={700} height={300} data={balanceData}>
                        <XAxis dataKey="name" fontSize={10} />
                        <YAxis fontSize={10} />
                        <Area type="monotone" dataKey="balance" stroke={accentColour} fill={accentColour} fillOpacity={0.3} />
                    </AreaChart>
                </div>
            </Page>
            
            {/* Page 3: Spending & Table */}
            <Page pageNumber={3}>
                <header style={headerStyle}><h1 style={pageTitleStyle}>Spending & Transactions</h1></header>
                
                <h2 style={sectionTitleStyle}>Spending by Category</h2>
                <div style={{...chartContainerStyle, height: '300px', marginBottom: '20px'}}>
                     {spendingData.length > 0 ? (
                        <RechartsPieChart width={700} height={300}>
                            <Pie data={spendingData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
                                {spendingData.map((entry: any, index: number) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                            </Pie>
                        </RechartsPieChart>
                     ) : <p>No expense data.</p>}
                </div>

                 <h2 style={sectionTitleStyle}>Recent Transactions</h2>
                 <div style={{ overflowY: 'auto', flexGrow: 1 }}>
                    <table style={tableStyle}>
                        <thead><tr><th style={thStyle}>Date</th><th style={thStyle}>Description</th><th style={thStyle}>Category</th><th style={thStyle}>Amount</th></tr></thead>
                        <tbody>
                            {periodTransactions.slice(0, 15).map(tx => (
                                <tr key={tx.id}>
                                    <td style={tdStyle}>{formatDate(tx.date, dateFormat)}</td>
                                    <td style={tdStyle}>{tx.description}</td>
                                    <td style={tdStyle}>{tx.category}</td>
                                    <td style={{...tdStyle, color: tx.type === 'income' ? incomeColor : expenseColor }}>
                                        {formatCurrency(tx.amount, currency as any)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                 </div>
            </Page>
        </div>
    );
};


const ReportsPage: React.FC = () => {
    const { transactions, settings, user, updateUserStats, addToast, accentColour } = useAppContext();
    const [period, setPeriod] = useState<BudgetPeriod>('monthly');
    const [chartType, setChartType] = useState<ChartType>('cashflow');
    const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
    const pdfLayoutRef = useRef<HTMLDivElement>(null);
    const currency = settings?.currency || 'USD';
    const dateFormat = settings?.dateFormat || 'MM/DD/YYYY';

    // Optimize transaction processing: parse dates once and sort
    const processedTransactions = useMemo(() => {
        return transactions.map(t => ({
            ...t,
            timestamp: parseLocalDate(t.date).getTime()
        })).sort((a, b) => a.timestamp - b.timestamp);
    }, [transactions]);

    const [startDate, endDate] = useMemo(() => getBudgetPeriodRange(period), [period]);
    const startTimestamp = startDate.getTime();
    const endTimestamp = endDate.getTime();
    
    // Efficiently filter using timestamps
    const periodTransactions = useMemo(() => {
        return processedTransactions.filter(t => t.timestamp >= startTimestamp && t.timestamp <= endTimestamp);
    }, [processedTransactions, startTimestamp, endTimestamp]);

    // Summary Metrics
    const { totalIncome, totalExpense, netSavings, savingsRate } = useMemo(() => {
        const income = periodTransactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);
        const expense = periodTransactions.filter(t => t.type !== 'income').reduce((acc, t) => acc + t.amount, 0);
        const net = income - expense;
        const rate = income > 0 ? (net / income) * 100 : 0;
        return { totalIncome: income, totalExpense: expense, netSavings: net, savingsRate: rate };
    }, [periodTransactions]);

    // Data for Cash Flow (Bar Chart)
    const cashFlowData = useMemo(() => {
        const dataMap = new Map<string, { name: string; income: number; expense: number; dateVal: number }>();
        
        if (period === 'yearly') {
            for(let i=0; i<12; i++) {
                const d = new Date(startDate.getFullYear(), i, 1);
                const key = d.toLocaleString('default', { month: 'short' });
                dataMap.set(key, { name: key, income: 0, expense: 0, dateVal: i });
            }
        } else {
            for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
                 const key = formatDate(d, dateFormat);
                 const display = d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
                 dataMap.set(key, { name: display, income: 0, expense: 0, dateVal: d.getTime() });
            }
        }

        periodTransactions.forEach(tx => {
             const txDate = new Date(tx.timestamp);
             let key = '';
             if (period === 'yearly') {
                 key = txDate.toLocaleString('default', { month: 'short' });
             } else {
                 key = formatDate(txDate, dateFormat);
             }
             
             if (dataMap.has(key)) {
                 const entry = dataMap.get(key)!;
                 if (tx.type === 'income') entry.income += tx.amount;
                 else entry.expense += tx.amount; 
             }
        });

        return Array.from(dataMap.values()).sort((a,b) => a.dateVal - b.dateVal);
    }, [periodTransactions, period, startDate, endDate, dateFormat]);

    // Data for Net Worth (Area Chart)
    const balanceData = useMemo(() => {
        let currentBalance = 0;
        for (const t of processedTransactions) {
            if (t.timestamp < startTimestamp) {
                currentBalance += (t.type === 'income' ? t.amount : -t.amount);
            } else {
                break; 
            }
        }

        const dataPoints: { name: string; balance: number; }[] = [];
        
        if (period === 'yearly') {
             for(let i=0; i<12; i++) {
                const monthName = new Date(startDate.getFullYear(), i, 1).toLocaleString('default', { month: 'short' });
                const monthlyNet = periodTransactions
                    .filter(t => new Date(t.timestamp).getMonth() === i)
                    .reduce((acc, tx) => acc + (tx.type === 'income' ? tx.amount : -tx.amount), 0);
                
                currentBalance += monthlyNet;
                dataPoints.push({ name: monthName, balance: currentBalance });
            }
        } else {
             for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
                const dStr = d.toISOString().split('T')[0];
                const dailyNet = periodTransactions
                    .filter(tx => tx.date === dStr)
                    .reduce((acc, tx) => acc + (tx.type === 'income' ? tx.amount : -tx.amount), 0);
                    
                currentBalance += dailyNet;
                dataPoints.push({ name: d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }), balance: currentBalance });
            }
        }
        return dataPoints;
    }, [processedTransactions, periodTransactions, startDate, endDate, period, startTimestamp]);

    // Data for Spending (Donut Chart)
    const spendingData = useMemo(() => {
        const expenseMap: { [key: string]: number } = {};
        let total = 0;
        
        periodTransactions.filter(t => t.type !== 'income').forEach(t => {
            const category = t.category || 'Uncategorized';
            expenseMap[category] = (expenseMap[category] || 0) + t.amount;
            total += t.amount;
        });

        const sorted = Object.entries(expenseMap)
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value);

        if (sorted.length > 5) {
            const top = sorted.slice(0, 5);
            const othersValue = sorted.slice(5).reduce((acc, curr) => acc + curr.value, 0);
            if (othersValue > 0) top.push({ name: 'Others', value: othersValue });
            return { data: top, total };
        }
        return { data: sorted, total };
    }, [periodTransactions]);

    const handleDownloadPdf = async () => {
        setIsGeneratingPdf(true);
        addToast("Generating your report...", "info");
        const { jsPDF } = window.jspdf;
        const html2canvas = window.html2canvas;
        const element = pdfLayoutRef.current;
        
        if (!element || !element.children[0] || !element.children[0].children) {
            addToast("Report element not ready. Please try again.", "error");
            setIsGeneratingPdf(false);
            return;
        }
        
        try {
            await new Promise(resolve => setTimeout(resolve, 500)); 
            const pages = element.children[0].children;
            const pdf = new jsPDF('p', 'in', 'a4');
            
            for (let i = 0; i < pages.length; i++) {
                const canvas = await html2canvas(pages[i] as HTMLElement, { scale: 2, useCORS: true });
                const imgData = canvas.toDataURL('image/png');
                if (i > 0) pdf.addPage();
                pdf.addImage(imgData, 'PNG', 0, 0, 8.5, 11, undefined, 'FAST');
            }
            
            pdf.save(`FinanceFlow-Report-${formatDate(new Date(), 'YYYY-MM-DD')}.pdf`);
            await updateUserStats({ reportsGenerated: 1 });
            addToast("Report downloaded successfully!", "success");
        } catch (error) {
            console.error("PDF Generation Error:", error);
            addToast("Could not generate PDF.", "error");
        } finally {
            setIsGeneratingPdf(false);
        }
    };

    const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#AF19FF', '#FF4560'];
    const accentColorValue = `hsl(var(--color-accent))`;

    const renderChart = () => {
        switch (chartType) {
            case 'cashflow':
                return (
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={cashFlowData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--color-border)/0.5)" />
                            <XAxis dataKey="name" stroke="hsl(var(--color-muted-foreground))" fontSize={11} tickLine={false} axisLine={false} dy={10} />
                            <YAxis stroke="hsl(var(--color-muted-foreground))" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(value) => formatCurrency(value, currency, { notation: "compact" })} />
                            <Tooltip content={<CustomTooltip currency={currency} />} cursor={{fill: 'hsl(var(--color-muted)/0.2)', radius: 8}} />
                            <Bar dataKey="income" name="Income" fill="#10b981" radius={[6, 6, 0, 0]} barSize={32} />
                            <Bar dataKey="expense" name="Expense" fill="#f43f5e" radius={[6, 6, 0, 0]} barSize={32} />
                        </BarChart>
                    </ResponsiveContainer>
                );
            case 'balance':
                return (
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={balanceData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                            <defs>
                                <linearGradient id="colorBalance" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor={accentColorValue} stopOpacity={0.3}/>
                                    <stop offset="95%" stopColor={accentColorValue} stopOpacity={0}/>
                                </linearGradient>
                            </defs>
                            <XAxis dataKey="name" stroke="hsl(var(--color-muted-foreground))" fontSize={11} tickLine={false} axisLine={false} dy={10} />
                            <YAxis stroke="hsl(var(--color-muted-foreground))" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(value) => formatCurrency(value, currency, { notation: "compact" })} />
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--color-border)/0.5)" />
                            <Tooltip content={<CustomTooltip currency={currency} />} />
                            <Area type="monotone" dataKey="balance" stroke={accentColorValue} fillOpacity={1} fill="url(#colorBalance)" strokeWidth={3} />
                        </AreaChart>
                    </ResponsiveContainer>
                );
            case 'spending':
                return (
                    <div className="flex flex-col md:flex-row items-center justify-between h-full w-full gap-8">
                         <div className="w-full md:w-1/2 h-[300px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <RechartsPieChart>
                                    <Pie
                                        data={spendingData.data}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius="60%"
                                        outerRadius="80%"
                                        paddingAngle={4}
                                        dataKey="value"
                                        stroke="hsl(var(--color-card))"
                                        strokeWidth={4}
                                        cornerRadius={6}
                                    >
                                        {spendingData.data.map((entry: any, index: number) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip content={<CustomTooltip currency={currency} />} />
                                </RechartsPieChart>
                            </ResponsiveContainer>
                         </div>
                         <div className="w-full md:w-1/2 overflow-y-auto max-h-[300px] pr-2 space-y-3">
                            {spendingData.data.map((entry: any, index: number) => (
                                <div key={index} className="flex flex-col gap-1">
                                    <div className="flex justify-between items-center text-sm">
                                        <div className="flex items-center gap-2">
                                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                                            <span className="font-medium">{entry.name}</span>
                                        </div>
                                        <span className="text-muted-foreground">{((entry.value / spendingData.total) * 100).toFixed(1)}%</span>
                                    </div>
                                    <div className="flex justify-between items-center text-xs text-muted-foreground">
                                        <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden mr-3">
                                            <div className="h-full rounded-full" style={{ width: `${(entry.value / spendingData.total) * 100}%`, backgroundColor: COLORS[index % COLORS.length] }} />
                                        </div>
                                        <span className="shrink-0 font-mono">{formatCurrency(entry.value, currency)}</span>
                                    </div>
                                </div>
                            ))}
                         </div>
                    </div>
                );
            default: return null;
        }
    };

    return (
        <>
            <motion.div 
                initial={{ opacity: 0, y: 20 }} 
                animate={{ opacity: 1, y: 0 }} 
                className="space-y-6 pb-8"
            >
                {/* Header Section */}
                <div className="flex flex-col md:flex-row items-center justify-between gap-6 glass-card p-6 rounded-3xl border border-border/50">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">Analytics</h1>
                        <p className="text-muted-foreground mt-1">Deep dive into your financial health.</p>
                    </div>
                    
                    <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
                        <div className="flex bg-muted/50 p-1.5 rounded-2xl w-full sm:w-auto overflow-hidden">
                             {(['daily', 'weekly', 'monthly', 'yearly'] as BudgetPeriod[]).map(p => (
                                <button
                                    key={p} 
                                    onClick={() => setPeriod(p)}
                                    className={`relative flex-1 sm:flex-none px-4 py-2 text-sm font-semibold rounded-xl transition-all duration-200 z-10 ${period === p ? 'text-accent-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                                >
                                    {period === p && (
                                        <motion.div 
                                            layoutId="period-selector"
                                            className="absolute inset-0 bg-white dark:bg-zinc-800 shadow-sm rounded-xl -z-10"
                                            transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                                        />
                                    )}
                                    <span className="capitalize">{p}</span>
                                </button>
                            ))}
                        </div>
                        <Button onClick={handleDownloadPdf} variant="outline" className="w-full sm:w-auto rounded-2xl border-border/50 bg-transparent hover:bg-muted" disabled={isGeneratingPdf}>
                            <Download className="mr-2 h-4 w-4" /> Export
                        </Button>
                    </div>
                </div>

                {/* Metrics Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <MetricCard 
                        title="Total Income" 
                        value={formatCurrency(totalIncome, currency)} 
                        icon={TrendingUp} 
                        color="text-emerald-500" 
                        bgColor="bg-emerald-500/10"
                    />
                    <MetricCard 
                        title="Total Expense" 
                        value={formatCurrency(totalExpense, currency)} 
                        icon={TrendingDown} 
                        color="text-rose-500" 
                        bgColor="bg-rose-500/10"
                    />
                     <MetricCard 
                        title="Net Savings" 
                        value={formatCurrency(netSavings, currency)} 
                        icon={Wallet} 
                        trend={savingsRate}
                        color={netSavings >= 0 ? "text-emerald-500" : "text-rose-500"}
                        bgColor={netSavings >= 0 ? "bg-emerald-500/10" : "bg-rose-500/10"}
                    />
                </div>

                {/* Main Chart Section */}
                <Card className="min-h-[500px] flex flex-col border-border/50 shadow-lg">
                    <CardHeader className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-2 border-b border-border/40">
                        <div>
                             <CardTitle className="flex items-center gap-2">
                                {chartType === 'cashflow' ? <BarChartIcon className="w-5 h-5 text-accent" /> :
                                 chartType === 'balance' ? <LineChartIcon className="w-5 h-5 text-accent" /> :
                                 <PieChartIcon className="w-5 h-5 text-accent" />}
                                {chartType === 'cashflow' ? 'Cash Flow' : chartType === 'balance' ? 'Net Worth Trend' : 'Spending Breakdown'}
                             </CardTitle>
                        </div>
                        
                        <div className="flex bg-muted/50 p-1 rounded-xl">
                            {[
                                { id: 'cashflow', label: 'Cash Flow', icon: BarChartIcon },
                                { id: 'balance', label: 'Trends', icon: LineChartIcon },
                                { id: 'spending', label: 'Breakdown', icon: PieChartIcon }
                            ].map((type) => (
                                <button
                                    key={type.id}
                                    onClick={() => setChartType(type.id as ChartType)}
                                    className={`relative flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${chartType === type.id ? 'text-accent' : 'text-muted-foreground hover:text-foreground'}`}
                                >
                                    {chartType === type.id && (
                                        <motion.div 
                                            layoutId="chart-type-selector"
                                            className="absolute inset-0 bg-background shadow-sm rounded-lg border border-border/50"
                                            initial={false}
                                            transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                                        />
                                    )}
                                    <span className="relative z-10 flex items-center gap-2">
                                        <type.icon className="w-4 h-4" />
                                        <span className="hidden sm:inline">{type.label}</span>
                                    </span>
                                </button>
                            ))}
                        </div>
                    </CardHeader>
                    
                    <CardContent className="flex-1 p-6 relative">
                         <AnimatePresence mode="wait">
                            <motion.div
                                key={chartType}
                                initial={{ opacity: 0, scale: 0.98 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.98 }}
                                transition={{ duration: 0.3 }}
                                className="w-full h-[400px]"
                            >
                                {periodTransactions.length > 0 ? renderChart() : (
                                    <div className="flex flex-col items-center justify-center h-full text-muted-foreground opacity-50">
                                        <BarChartIcon className="w-16 h-16 mb-4" strokeWidth={1} />
                                        <p className="text-lg font-medium">No data for this period</p>
                                    </div>
                                )}
                            </motion.div>
                         </AnimatePresence>
                    </CardContent>
                </Card>
            </motion.div>

            {/* Hidden PDF Layout */}
            <div style={{ position: 'fixed', left: '-9999px', top: 0, zIndex: -1 }}>
                <div ref={pdfLayoutRef}>
                    {user && settings && (
                        <PdfReportLayout 
                            user={user} 
                            currency={currency} 
                            period={period} 
                            periodTransactions={periodTransactions} 
                            cashFlowData={cashFlowData.map(d => ({...d}))} 
                            balanceData={balanceData} 
                            spendingData={spendingData.data}
                            dateFormat={dateFormat} 
                            accentColour={accentColour.hex}
                        />
                    )}
                </div>
            </div>
        </>
    );
};

export default React.memo(ReportsPage);
