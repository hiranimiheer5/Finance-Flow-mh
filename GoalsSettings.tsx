import React, { useState, FormEvent, useMemo } from 'react';
import { useAppContext } from '../../hooks/useAppContext';
import { Card, CardContent, Button, Modal, Input, ProgressBar } from '../../components/UI';
import { PlusCircle, Edit, Trash2, PiggyBank, AlertTriangle } from 'lucide-react';
import type { SavingGoal } from '../../types';
import { formatCurrency, formatDate } from '../../utils/formatting';

const GoalForm: React.FC<{ goal?: SavingGoal; onDone: () => void }> = ({ goal, onDone }) => {
    const { addSavingGoal, updateSavingGoal, addToast, settings } = useAppContext();
    const [name, setName] = useState(goal?.name || '');
    const [targetAmount, setTargetAmount] = useState(goal?.targetAmount?.toString() || '');
    const [deadline, setDeadline] = useState(goal?.deadline ? goal.deadline.split('T')[0] : '');

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!name || !targetAmount || !settings) return addToast('Please fill out Name and Target Amount.', 'error');
        
        const goalData = { name, targetAmount: parseFloat(targetAmount), deadline: deadline || undefined };
        if (goal) {
            await updateSavingGoal({ ...goal, ...goalData });
            addToast('Goal updated!', 'success');
        } else {
            await addSavingGoal(goalData);
            addToast('Goal created!', 'success');
        }
        onDone();
    };
    
    if (!settings) return null;

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <Input placeholder="Goal Name (e.g., New Laptop, Vacation)" value={name} onChange={e => setName(e.target.value)} required/>
            <Input type="number" placeholder={`Target Amount in ${settings.currency}`} value={targetAmount} onChange={e => setTargetAmount(e.target.value)} step="0.01" min="0" required/>
            <div>
                <label className="text-sm text-muted-foreground">Deadline (Optional)</label>
                <Input type="date" value={deadline} onChange={e => setDeadline(e.target.value)} />
            </div>
            <Button type="submit" className="w-full">{goal ? 'Update Goal' : 'Create Goal'}</Button>
        </form>
    );
};

const GoalsSettings: React.FC = () => {
    const { goalsWithProgress, deleteSavingGoal, addFundsToGoal, settings, addToast } = useAppContext();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedGoal, setSelectedGoal] = useState<SavingGoal | undefined>(undefined);
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [goalToDelete, setGoalToDelete] = useState<string | null>(null);
    
    const currency = settings?.currency || 'USD';
    const dateFormat = settings?.dateFormat || 'MM/DD/YYYY';

    const handleAdd = () => { setSelectedGoal(undefined); setIsModalOpen(true); };
    const handleEdit = (goal: SavingGoal) => { setSelectedGoal(goal); setIsModalOpen(true); };
    
    const handleDeleteClick = (id: string) => {
        setGoalToDelete(id);
        setIsConfirmModalOpen(true);
    };

    const handleConfirmDelete = async () => {
        if (goalToDelete) {
            await deleteSavingGoal(goalToDelete);
            addToast('Savings goal deleted.', 'success');
        }
        setIsConfirmModalOpen(false);
        setGoalToDelete(null);
    };
    
    const handleAddFunds = (goal: SavingGoal) => {
        const amountStr = prompt(`Add funds to "${goal.name}" (in ${currency}):\nCurrent: ${formatCurrency(goal.currentAmount, currency)}\nTarget: ${formatCurrency(goal.targetAmount, currency)}`);
        if (amountStr) {
            const amount = parseFloat(amountStr);
            if (!isNaN(amount) && amount > 0) addFundsToGoal(goal.id, amount);
        }
    }

    return (
        <>
            <div className="space-y-6">
                <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
                    <div>
                        <h1 className="text-3xl font-bold">Savings Goals</h1>
                        <p className="text-muted-foreground">Create and manage your savings goals.</p>
                    </div>
                    <Button onClick={handleAdd}><PlusCircle className="mr-2 h-4 w-4" /> Add Goal</Button>
                </div>
                <Card>
                    <CardContent className="pt-6">
                        <div className="space-y-4">
                            {goalsWithProgress.length > 0 ? goalsWithProgress.map(g => (
                                <div key={g.id} className="p-4 border rounded-lg">
                                    <div className="flex items-start justify-between">
                                        <div>
                                            <h4 className="font-semibold">{g.name}</h4>
                                            <p className="text-sm text-muted-foreground">Target: {formatCurrency(g.targetAmount, currency)}{g.deadline && ` by ${formatDate(g.deadline, dateFormat)}`}</p>
                                        </div>
                                        <div className="flex gap-1">
                                            <Button size="icon" variant="ghost" onClick={() => handleEdit(g)}><Edit className="w-4 h-4"/></Button>
                                            <Button size="icon" variant="ghost" onClick={() => handleDeleteClick(g.id)}><Trash2 className="w-4 h-4 text-red-500"/></Button>
                                        </div>
                                    </div>
                                    <div className="mt-2">
                                        <div className="flex justify-between mb-1 text-sm">
                                            <span>{formatCurrency(g.currentAmount, currency)} saved</span>
                                            <span>{g.progress.toFixed(0)}%</span>
                                        </div>
                                        <ProgressBar value={g.progress} />
                                    </div>
                                    {g.currentAmount < g.targetAmount && (
                                        <div className="mt-3 text-right">
                                            <Button size="sm" onClick={() => handleAddFunds(g)}><PiggyBank className="w-4 h-4 mr-2" />Add Funds</Button>
                                        </div>
                                    )}
                                </div>
                            )) : (
                                <p className="py-8 text-center text-muted-foreground">No savings goals created yet. Click "Add Goal" to start.</p>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>
            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={selectedGoal ? 'Edit Goal' : 'Add New Goal'}>
                <GoalForm goal={selectedGoal} onDone={() => setIsModalOpen(false)} />
            </Modal>
            
            <Modal isOpen={isConfirmModalOpen} onClose={() => setIsConfirmModalOpen(false)} title="Confirm Deletion">
                <div className="text-center">
                    <AlertTriangle className="w-16 h-16 mx-auto text-red-500" />
                    <p className="mt-4 text-card-foreground">Are you sure you want to delete this savings goal? This action cannot be undone.</p>
                    <div className="flex justify-center gap-4 mt-6">
                        <Button variant="secondary" onClick={() => setIsConfirmModalOpen(false)} className="w-28">Cancel</Button>
                        <Button variant="destructive" onClick={handleConfirmDelete} className="w-28">Delete</Button>
                    </div>
                </div>
            </Modal>
        </>
    );
};

export default React.memo(GoalsSettings);
