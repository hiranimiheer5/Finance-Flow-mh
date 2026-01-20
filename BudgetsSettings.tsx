import React, { useState, FormEvent, useMemo, useEffect } from 'react';
import { useAppContext } from '../../hooks/useAppContext';
import { Card, CardContent, Button, Modal, Input, ProgressBar } from '../../components/UI';
import { PlusCircle, Edit, Trash2, AlertTriangle } from 'lucide-react';
import type { Budget, BudgetPeriod } from '../../types';
import { formatCurrency, getBudgetPeriodRange, parseLocalDate } from '../../utils/formatting';

const BudgetForm: React.FC<{ budget?: Budget; onDone: () => void }> = ({ budget, onDone }) => {
    const { addBudget, updateBudget, addToast, settings } = useAppContext();
    const [name, setName] = useState(budget?.name || '');
    const [amount, setAmount] = useState(budget?.amount?.toString() || '');
    const [period, setPeriod] = useState<BudgetPeriod>(budget?.period || 'monthly');

    const [isGeneral, setIsGeneral] = useState(budget?.category?.trim().toLowerCase() === 'general');
    const [category, setCategory] = useState(budget?.category?.trim().toLowerCase() !== 'general' ? (budget?.category || '') : '');

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        const finalCategory = isGeneral ? 'General' : category;
        if (!name || !finalCategory || !amount || !settings) {
            addToast('Please fill all fields.', 'error');
            return;
        }
        
        const budgetData = { name, category: finalCategory.trim(), amount: parseFloat(amount), period };
        if (budget) {
            await updateBudget({ ...budgetData, id: budget.id, userId: budget.userId });
            addToast('Budget updated!', 'success');
        } else {
            await addBudget(budgetData);
            addToast('Budget created!', 'success');
        }
        onDone();
    };
    
    if (!settings) return null;

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <Input placeholder="Budget Name (e.g., Monthly Spending)" value={name} onChange={e => setName(e.target.value)} required />
            
            <div className="flex items-center space-x-2">
                <input 
                    type="checkbox" 
                    id="isGeneralBudget" 
                    checked={isGeneral} 
                    onChange={() => setIsGeneral(!isGeneral)} 
                    className="h-4 w-4 rounded border-border text-accent focus:ring-accent"
                />
                <label htmlFor="isGeneralBudget" className="text-sm font-medium text-card-foreground">
                    General budget for all expenses
                </label>
            </div>
            
            <Input 
                placeholder="Category (e.g., Food)" 
                value={isGeneral ? 'General' : category}
                onChange={e => setCategory(e.target.value)} 
                required={!isGeneral}
                disabled={isGeneral}
                className={isGeneral ? "bg-muted cursor-not-allowed" : ""}
            />
            
            <Input type="number" placeholder={`Amount in ${settings.currency}`} value={amount} onChange={e => setAmount(e.target.value)} step="0.01" min="0" required/>
            <select value={period} onChange={e => setPeriod(e.target.value as BudgetPeriod)} className="w-full p-2 border rounded-lg bg-card focus:ring-2 focus:ring-accent focus:outline-none">
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
            </select>
            <Button type="submit" className="w-full">{budget ? 'Update Budget' : 'Create Budget'}</Button>
        </form>
    );
};

const BudgetsSettings: React.FC = () => {
    const { budgetsWithProgress, deleteBudget, settings, addToast } = useAppContext();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedBudget, setSelectedBudget] = useState<Budget | undefined>(undefined);
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [budgetToDelete, setBudgetToDelete] = useState<string | null>(null);
    
    const currency = settings?.currency || 'USD';
    
    const handleAdd = () => { setSelectedBudget(undefined); setIsModalOpen(true); };
    const handleEdit = (budget: Budget) => { setSelectedBudget(budget); setIsModalOpen(true); };
    
    const handleDeleteClick = (id: string) => {
        setBudgetToDelete(id);
        setIsConfirmModalOpen(true);
    };

    const handleConfirmDelete = async () => {
        if (budgetToDelete) {
            await deleteBudget(budgetToDelete);
            addToast('Budget deleted.', 'success');
        }
        setIsConfirmModalOpen(false);
        setBudgetToDelete(null);
    };

    return (
        <>
            <div className="space-y-6">
                 <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
                    <div>
                        <h1 className="text-3xl font-bold">Budgets</h1>
                        <p className="text-muted-foreground">Set and manage your spending limits.</p>
                    </div>
                    <Button onClick={handleAdd}><PlusCircle className="mr-2 h-4 w-4" /> Add Budget</Button>
                </div>
                <Card>
                    <CardContent className="pt-6">
                        <div className="space-y-4">
                            {budgetsWithProgress.length > 0 ? budgetsWithProgress.map(b => (
                                <div key={b.id} className="p-4 border rounded-lg">
                                    <div className="flex items-start justify-between">
                                        <div>
                                            <h4 className="font-semibold">{b.name} <span className="text-sm font-normal text-muted-foreground">({b.category})</span></h4>
                                            <p className="text-sm text-muted-foreground capitalize">{b.period} Budget</p>
                                        </div>
                                        <div className="flex gap-1">
                                            <Button size="icon" variant="ghost" onClick={() => handleEdit(b)}><Edit className="w-4 h-4"/></Button>
                                            <Button size="icon" variant="ghost" onClick={() => handleDeleteClick(b.id)}><Trash2 className="w-4 h-4 text-red-500"/></Button>
                                        </div>
                                    </div>
                                    <div className="mt-2">
                                        <div className="flex justify-between mb-1 text-sm">
                                            <span className="font-medium">{formatCurrency(b.spent, currency)} spent</span>
                                            <span className={b.spent > b.amount ? 'text-red-500 font-bold' : ''}>{formatCurrency(b.amount, currency)}</span>
                                        </div>
                                        <ProgressBar value={b.progress} />
                                    </div>
                                </div>
                            )) : (
                                <p className="py-8 text-center text-muted-foreground">No budgets created yet. Click "Add Budget" to start.</p>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>
            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={selectedBudget ? 'Edit Budget' : 'Add New Budget'}>
                <BudgetForm budget={selectedBudget} onDone={() => setIsModalOpen(false)} />
            </Modal>
            
            <Modal isOpen={isConfirmModalOpen} onClose={() => setIsConfirmModalOpen(false)} title="Confirm Deletion">
                <div className="text-center">
                    <AlertTriangle className="w-16 h-16 mx-auto text-red-500" />
                    <p className="mt-4 text-card-foreground">Are you sure you want to delete this budget? This action cannot be undone.</p>
                    <div className="flex justify-center gap-4 mt-6">
                        <Button variant="secondary" onClick={() => setIsConfirmModalOpen(false)} className="w-28">Cancel</Button>
                        <Button variant="destructive" onClick={handleConfirmDelete} className="w-28">Delete</Button>
                    </div>
                </div>
            </Modal>
        </>
    );
};

export default React.memo(BudgetsSettings);
