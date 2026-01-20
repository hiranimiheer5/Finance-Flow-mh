import React, { useState, FormEvent, useMemo } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { Card, Button, Input, Modal, Select, Badge } from '../components/UI';
import type { Transaction, TransactionType } from '../types';
import { Plus, Search, Filter, Trash2, Edit2, Calendar, ArrowUpRight, ArrowDownRight, ArrowRight, Tag } from 'lucide-react';
import { motion } from 'framer-motion';
import { formatCurrency } from '../utils/formatting';

const groupTransactionsByDate = (transactions: Transaction[]) => {
    const groups: { [key: string]: Transaction[] } = {};
    transactions.forEach(tx => {
        const dateKey = tx.date; 
        if (!groups[dateKey]) groups[dateKey] = [];
        groups[dateKey].push(tx);
    });
    return Object.entries(groups).sort((a, b) => b[0].localeCompare(a[0]));
};

const getRelativeDateLabel = (dateStr: string) => {
    const date = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    if (date.toDateString() === today.toDateString()) return 'Today';
    if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
};

const TransactionForm: React.FC<{ transaction?: Transaction; onDone: () => void }> = ({ transaction, onDone }) => {
    const { addTransaction, updateTransaction, settings, addToast } = useAppContext();
    const [type, setType] = useState<TransactionType>(transaction?.type || settings?.defaultTransactionType || 'expense');
    const [description, setDescription] = useState(transaction?.description || '');
    const [amount, setAmount] = useState(transaction?.amount?.toString() || '');
    const [category, setCategory] = useState(transaction?.category || '');
    const [date, setDate] = useState(transaction?.date || new Date().toISOString().split('T')[0]);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!description || !amount || !category || !date) return addToast('Please fill out all fields', 'error');
        const data = { type, description, amount: parseFloat(amount), category: category.trim(), date };
        try {
            transaction ? await updateTransaction({ ...transaction, ...data }) : await addTransaction(data);
            addToast(`Transaction ${transaction ? 'updated' : 'added'}`, 'success');
            onDone();
        } catch (e) { addToast('Something went wrong', 'error'); }
    };
    
    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            <div className="flex p-1 bg-muted rounded-xl">
                {(['income', 'expense', 'transfer'] as const).map(t => (
                    <button
                        key={t} type="button" onClick={() => setType(t)}
                        className={`flex-1 py-2.5 text-sm font-semibold rounded-lg capitalize transition-all ${type === t ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                    >
                        {t}
                    </button>
                ))}
            </div>
            <div className="space-y-4">
                <Input placeholder="Description" value={description} onChange={e => setDescription(e.target.value)} required />
                <div className="grid grid-cols-2 gap-4">
                    <Input type="number" placeholder="0.00" value={amount} onChange={e => setAmount(e.target.value)} required step="0.01" min="0" />
                    <Input type="date" value={date} onChange={e => setDate(e.target.value)} required />
                </div>
                <Input placeholder="Category" value={category} onChange={e => setCategory(e.target.value)} required />
            </div>
            <Button type="submit" className="w-full" size="lg">{transaction ? "Save Changes" : "Add Transaction"}</Button>
        </form>
    );
};

const TransactionsPage: React.FC = () => {
    const { transactions, settings, deleteTransaction, addToast } = useAppContext();
    const [searchQuery, setSearchQuery] = useState('');
    const [filterType, setFilterType] = useState<TransactionType | 'all'>('all');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingTx, setEditingTx] = useState<Transaction | undefined>(undefined);
    const currency = settings?.currency || 'USD';

    const filteredTransactions = useMemo(() => {
        return transactions.filter(tx => {
            const matchesSearch = tx.description.toLowerCase().includes(searchQuery.toLowerCase()) || tx.category.toLowerCase().includes(searchQuery.toLowerCase());
            const matchesType = filterType === 'all' || tx.type === filterType;
            return matchesSearch && matchesType;
        });
    }, [transactions, searchQuery, filterType]);

    const groupedTransactions = useMemo(() => groupTransactionsByDate(filteredTransactions), [filteredTransactions]);

    return (
        <div className="space-y-6 max-w-5xl mx-auto">
            <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center sticky top-0 bg-background/80 backdrop-blur-xl z-20 py-4 -mx-4 px-4 border-b border-border/50">
                <div className="relative w-full sm:w-72">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input placeholder="Search..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pl-10" />
                </div>
                <div className="flex gap-2 w-full sm:w-auto">
                    <Select value={filterType} onChange={(e) => setFilterType(e.target.value as any)} className="w-full sm:w-32">
                        <option value="all">All</option>
                        <option value="income">Income</option>
                        <option value="expense">Expense</option>
                    </Select>
                    <Button onClick={() => { setEditingTx(undefined); setIsModalOpen(true); }} className="shrink-0 gap-2">
                        <Plus className="w-4 h-4" /> Add
                    </Button>
                </div>
            </div>

            <div className="space-y-8">
                {groupedTransactions.map(([date, txs]) => (
                    <motion.div key={date} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
                        <div className="flex items-center gap-2 px-1">
                            <Calendar className="w-4 h-4 text-accent" />
                            <h3 className="font-semibold text-sm text-muted-foreground sticky top-20">{getRelativeDateLabel(date)}</h3>
                        </div>
                        <Card className="overflow-hidden border-border/60 shadow-sm">
                            <div className="divide-y divide-border/40">
                                {txs.map(tx => (
                                    <div key={tx.id} className="p-4 flex items-center justify-between hover:bg-muted/30 transition-colors group">
                                        <div className="flex items-center gap-4">
                                            <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                                                tx.type === 'income' ? 'bg-emerald-500/10 text-emerald-600' : 
                                                tx.type === 'expense' ? 'bg-rose-500/10 text-rose-600' : 'bg-blue-500/10 text-blue-600'
                                            }`}>
                                                {tx.type === 'income' ? <ArrowUpRight className="w-5 h-5" /> : 
                                                 tx.type === 'expense' ? <ArrowDownRight className="w-5 h-5" /> : <ArrowRight className="w-5 h-5" />}
                                            </div>
                                            <div>
                                                <p className="font-semibold text-foreground">{tx.description}</p>
                                                <div className="flex items-center gap-2 mt-0.5">
                                                    <Badge variant="secondary" className="text-[10px] h-5 px-1.5 font-medium"><Tag className="w-3 h-3 mr-1" />{tx.category}</Badge>
                                                </div>
                                            </div>
                                        </div>
                                        
                                        <div className="flex items-center gap-6">
                                            <span className={`font-mono font-semibold text-base ${tx.type === 'income' ? 'text-emerald-600' : 'text-foreground'}`}>
                                                {tx.type === 'income' ? '+' : ''}{formatCurrency(tx.amount, currency)}
                                            </span>
                                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <button onClick={() => { setEditingTx(tx); setIsModalOpen(true); }} className="p-2 hover:bg-muted rounded-full text-muted-foreground hover:text-foreground">
                                                    <Edit2 className="w-4 h-4" />
                                                </button>
                                                <button onClick={() => { if(confirm("Delete?")) deleteTransaction(tx.id); }} className="p-2 hover:bg-red-500/10 rounded-full text-muted-foreground hover:text-red-500">
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </Card>
                    </motion.div>
                ))}
            </div>

            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingTx ? "Edit Transaction" : "New Transaction"}>
                <TransactionForm transaction={editingTx} onDone={() => setIsModalOpen(false)} />
            </Modal>
        </div>
    );
};

export default React.memo(TransactionsPage);