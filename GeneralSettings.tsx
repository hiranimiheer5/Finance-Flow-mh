import React from 'react';
import { useAppContext } from '../../hooks/useAppContext';
import { Card, CardContent, Button, CardDescription, CardHeader, CardTitle } from '../../components/UI';
import type { TransactionType, DateFormat } from '../../types';
import { formatDate } from '../../utils/formatting';

const GeneralSettings: React.FC = () => {
    const { settings, updateSettings } = useAppContext();
    
    const handleTransactionTypeChange = (type: TransactionType) => {
        updateSettings({ defaultTransactionType: type });
    };

    const handleDateFormatChange = (format: DateFormat) => {
        updateSettings({ dateFormat: format });
    };

    if (!settings) return null;

    const dateFormatOptions: DateFormat[] = ['MM/DD/YYYY', 'DD/MM/YYYY', 'YYYY-MM-DD'];

    return (
        <Card>
            <CardHeader>
                <CardTitle>General Settings</CardTitle>
                <CardDescription>Manage date formats, currency, and default settings.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div>
                    <label className="font-medium text-card-foreground">Default Transaction Type</label>
                    <p className="text-sm text-muted-foreground">Set the default selection when adding a new transaction.</p>
                    <div className="flex gap-2 mt-2">
                        <Button variant={settings.defaultTransactionType === 'income' ? 'primary' : 'outline'} onClick={() => handleTransactionTypeChange('income')}>Income</Button>
                        <Button variant={settings.defaultTransactionType === 'expense' ? 'primary' : 'outline'} onClick={() => handleTransactionTypeChange('expense')}>Expense</Button>
                    </div>
                </div>
                <div className="border-t border-border" />
                <div>
                    <label className="font-medium text-card-foreground">Date Format</label>
                     <p className="text-sm text-muted-foreground">Choose how dates are displayed across the app.</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-2">
                        {dateFormatOptions.map((format) => {
                            const today = new Date();
                            const example = formatDate(today, format);
                            return (
                                <button
                                    key={format}
                                    onClick={() => handleDateFormatChange(format)}
                                    className={`p-4 border rounded-lg text-center transition-all focus:outline-none focus:ring-2 focus:ring-accent ${
                                        settings.dateFormat === format
                                            ? 'border-accent bg-accent/10'
                                            : 'border-transparent hover:border-border'
                                    }`}
                                >
                                    <p className="font-semibold text-lg text-card-foreground">{example}</p>
                                    <p className="text-sm text-muted-foreground">{format}</p>
                                </button>
                            );
                        })}
                    </div>
                </div>
                <div className="border-t border-border" />
                 <div>
                    <label className="font-medium text-card-foreground">Currency</label>
                    <p className="text-sm text-muted-foreground">Your primary currency is set during onboarding and cannot be changed here to maintain data integrity.</p>
                    <div className="w-full mt-2 p-2 border rounded-lg bg-muted text-muted-foreground font-semibold">
                        {settings.currency}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};

export default GeneralSettings;