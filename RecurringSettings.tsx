import React, { useState, FormEvent, useEffect } from 'react';
import { useAppContext } from '../../hooks/useAppContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, Button, Modal, Input } from '../../components/UI';
import { PlusCircle, Edit, Trash2, ArrowUpCircle, ArrowDownCircle, AlertTriangle } from 'lucide-react';
import type { RecurringTransaction, TransactionType } from '../../types';
import { formatCurrency, formatDate, getNextDueDate } from '../../utils/formatting';

const RecurringTransactionForm: React.FC<{ rt?: RecurringTransaction; onDone: () => void }> = ({ rt, onDone }) => {
    const { addRecurringTransaction, updateRecurringTransaction, addToast, settings } = useAppContext();
    const [type, setType] = useState<TransactionType>(rt?.type || 'expense');
    const [description, setDescription] = useState(rt?.description || '');
    const [amount, setAmount] = useState(rt?.amount?.toString() || '');
    const [category, setCategory] = useState(rt?.category || '');
    const [frequency, setFrequency] = useState<'daily'|'weekly'|'monthly'|'yearly'>(rt?.frequency || 'monthly');
    const [startDate, setStartDate] = useState(rt?.startDate ? rt.startDate.split('T')[0] : new Date().toISOString().split('T')[0]);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!description || !amount || !category || !startDate || !settings) return addToast('Please fill out all fields', 'error');

        const rtData = { type, description, amount: parseFloat(amount), category: category.trim(), frequency, startDate };
        if (rt) {
            await updateRecurringTransaction({ ...rt, ...rtData });
            addToast('Recurring transaction updated!', 'success');
        } else {
            await addRecurringTransaction(rtData);
            addToast('Recurring transaction created!', 'success');
        }
        onDone();
    };
    
    if (!settings) return null;

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
                <Button type="button" onClick={() => setType('income')} variant={type === 'income' ? 'primary' : 'outline'}>Income</Button>
                <Button type="button" onClick={() => setType('expense')} variant={type === 'expense' ? 'primary' : 'outline'}>Expense</Button>
            </div>
            <Input placeholder="Description (e.g., Netflix)" value={description} onChange={e => setDescription(e.target.value)} required/>
            <Input type="number" placeholder={`Amount in ${settings.currency}`} value={amount} onChange={e => setAmount(e.target.value)} step="0.01" min="0" required/>
            <Input placeholder="Category" value={category} onChange={e => setCategory(e.target.value)} required/>
            <select value={frequency} onChange={e => setFrequency(e.target.value as any)} className="w-full p-2 border rounded-lg bg-card focus:ring-2 focus:ring-accent focus:outline-none">
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
            </select>
            <div>
                <label className="text-sm text-muted-foreground">Start Date</label>
                <Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} required/>
            </div>
            <Button type="submit" className="w-full">{rt ? 'Update' : 'Create'}</Button>
        </form>
    );
};

const RecurringSettings: React.FC = () => {
    const { recurringTransactions, deleteRecurringTransaction, settings, addToast } = useAppContext();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedRt, setSelectedRt] = useState<RecurringTransaction | undefined>(undefined);
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [rtToDelete, setRtToDelete] = useState<string | null>(null);
    
    const currency = settings?.currency || 'USD';
    const dateFormat = settings?.dateFormat || 'MM/DD/YYYY';

    const handleAdd = () => { setSelectedRt(undefined); setIsModalOpen(true); };
    const handleEdit = (rt: RecurringTransaction) => { setSelectedRt(rt); setIsModalOpen(true); };
    
    const handleDeleteClick = (id: string) => {
        setRtToDelete(id);
        setIsConfirmModalOpen(true);
    };

    const handleConfirmDelete = async () => {
        if (rtToDelete) {
            await deleteRecurringTransaction(rtToDelete);
            addToast('Recurring item deleted.', 'success');
        }
        setIsConfirmModalOpen(false);
        setRtToDelete(null);
    };
    
    return (
        <>
            <Card>
                <CardHeader className="flex-row items-center justify-between">
                    <div>
                        <CardTitle>Recurring Transactions</CardTitle>
                        <CardDescription>Manage your automated bills and income.</CardDescription>
                    </div>
                    <Button onClick={handleAdd}><PlusCircle className="mr-2 h-4 w-4"/> Add New</Button>
                </CardHeader>
                <CardContent>
                    <div className="space-y-2">
                        {recurringTransactions.length > 0 ? recurringTransactions.map(rt => (
                            <div key={rt.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-muted">
                                <div className="flex items-center gap-4">
                                     <div className={`p-2 rounded-full ${rt.type === 'income' ? 'bg-green-500/10' : 'bg-red-500/10'}`}>
                                        {rt.type === 'income' ? <ArrowUpCircle className="text-green-500" /> : <ArrowDownCircle className="text-red-500" />}
                                    </div>
                                    <div>
                                        <p className="font-semibold">{rt.description}</p>
                                        <p className="text-sm text-muted-foreground capitalize">{rt.frequency} &bull; Next: {formatDate(getNextDueDate(rt), dateFormat)}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <p className={`font-bold ${rt.type === 'income' ? 'text-green-500' : 'text-red-500'}`}>
                                        {rt.type === 'income' ? '+' : '-'}{formatCurrency(rt.amount, currency)}
                                    </p>
                                    <div className="flex">
                                      <Button size="icon" variant="ghost" onClick={() => handleEdit(rt)}><Edit className="w-4 h-4"/></Button>
                                      <Button size="icon" variant="ghost" onClick={() => handleDeleteClick(rt.id)}><Trash2 className="w-4 h-4 text-red-500"/></Button>
                                    </div>
                                </div>
                            </div>
                        )) : (
                            <p className="py-8 text-center text-muted-foreground">No recurring transactions set up yet.</p>
                        )}
                    </div>
                </CardContent>
            </Card>
            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={selectedRt ? 'Edit Item' : 'Add New Item'}>
                <RecurringTransactionForm rt={selectedRt} onDone={() => setIsModalOpen(false)} />
            </Modal>
            
            <Modal isOpen={isConfirmModalOpen} onClose={() => setIsConfirmModalOpen(false)} title="Confirm Deletion">
                <div className="text-center">
                    <AlertTriangle className="w-16 h-16 mx-auto text-red-500" />
                    <p className="mt-4 text-card-foreground">Are you sure you want to delete this recurring item? This action cannot be undone.</p>
                    <div className="flex justify-center gap-4 mt-6">
                        <Button variant="secondary" onClick={() => setIsConfirmModalOpen(false)} className="w-28">Cancel</Button>
                        <Button variant="destructive" onClick={handleConfirmDelete} className="w-28">Delete</Button>
                    </div>
                </div>
            </Modal>
        </>
    );
};

export default React.memo(RecurringSettings);