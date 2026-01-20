import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppContext } from '../hooks/useAppContext';
import { Sun, Moon, CheckCircle, User as UserIcon, Wallet, Palette, ArrowRight, ArrowLeft } from 'lucide-react';
import { Button, Card, CardContent, Input } from '../components/UI';
import { ACCENT_COLOURS, CURRENCIES } from '../constants';
import type { BudgetPeriod, Theme, Currency, AccentColour } from '../types';

const OnboardingPage: React.FC = () => {
    const { settings, updateSettings, setBudgets, user, completeOnboarding, updateUser, addToast } = useAppContext();
    const navigate = useNavigate();
    const needsName = !user?.displayName;

    const steps = [
        ...(needsName ? [{ id: 'name', title: "Let's meet", desc: "What should we call you?", icon: UserIcon }] : []),
        { id: 'appearance', title: "Aesthetics", desc: "Choose your vibe.", icon: Palette },
        { id: 'currency', title: "Currency", desc: "Select your primary currency.", icon: Wallet },
        { id: 'budget', title: "First Budget", desc: "Set a spending target.", icon: CheckCircle },
    ];
    
    const [step, setStep] = useState(0);
    const [name, setName] = useState('');
    const [theme, setTheme] = useState<Theme>(() => window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    const [accent, setAccent] = useState<AccentColour>(ACCENT_COLOURS.find(c => c.name === settings?.accentColourName) || ACCENT_COLOURS[0]);
    const [currency, setCurrency] = useState<Currency>(settings?.currency || 'USD');
    const [budget, setBudget] = useState('');

    useEffect(() => {
        document.documentElement.className = theme;
        document.documentElement.style.setProperty('--color-accent', accent.hsl);
        document.documentElement.style.setProperty('--color-accent-foreground', accent.hslForeground);
    }, [theme, accent]);

    const handleFinish = async () => {
        if (steps[step].id === 'name' && !name) return addToast("Name required", "error");
        
        await Promise.all([
            updateSettings({ theme, accentColourName: accent.name, currency }),
            budget ? setBudgets([{ name: 'Monthly Budget', amount: parseFloat(budget), period: 'monthly', category: 'General' }]) : Promise.resolve(),
            needsName && name ? updateUser({ displayName: name }) : Promise.resolve()
        ]);
        
        await completeOnboarding();
        navigate('/dashboard');
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-background relative overflow-hidden">
             <div className="absolute top-[-20%] right-[-10%] w-[600px] h-[600px] bg-accent/10 rounded-full blur-[100px]" />
             <div className="absolute bottom-[-20%] left-[-10%] w-[500px] h-[500px] bg-purple-500/10 rounded-full blur-[100px]" />

            <div className="w-full max-w-2xl">
                <div className="flex justify-between items-end mb-8 px-2">
                    <div>
                        <h1 className="text-3xl font-bold">{steps[step].title}</h1>
                        <p className="text-muted-foreground">{steps[step].desc}</p>
                    </div>
                    <div className="flex gap-1">
                        {steps.map((_, i) => (
                            <motion.div key={i} className={`h-1.5 rounded-full ${i <= step ? 'bg-accent' : 'bg-muted'}`} animate={{ width: i === step ? 24 : 8 }} />
                        ))}
                    </div>
                </div>

                <Card className="overflow-hidden min-h-[400px] flex flex-col">
                    <CardContent className="p-8 flex-1 flex flex-col justify-center">
                        <AnimatePresence mode="wait">
                            <motion.div
                                key={step}
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                className="w-full"
                            >
                                {steps[step].id === 'name' && (
                                    <div className="space-y-4">
                                        <Input placeholder="Your Name" value={name} onChange={e => setName(e.target.value)} className="text-lg py-6" autoFocus />
                                    </div>
                                )}
                                {steps[step].id === 'appearance' && (
                                    <div className="space-y-8">
                                        <div className="grid grid-cols-2 gap-4">
                                            {['light', 'dark'].map((t) => (
                                                <button key={t} onClick={() => setTheme(t as Theme)} className={`p-6 border rounded-2xl flex flex-col items-center gap-3 transition-all ${theme === t ? 'border-accent bg-accent/5 ring-1 ring-accent' : 'hover:bg-muted/50'}`}>
                                                    {t === 'light' ? <Sun className="w-8 h-8"/> : <Moon className="w-8 h-8"/>}
                                                    <span className="capitalize font-medium">{t} Mode</span>
                                                </button>
                                            ))}
                                        </div>
                                        <div>
                                            <p className="mb-4 text-sm font-medium text-muted-foreground">Accent Color</p>
                                            <div className="flex flex-wrap gap-3 justify-center">
                                                {ACCENT_COLOURS.map(c => (
                                                    <button key={c.name} onClick={() => setAccent(c)} style={{ backgroundColor: c.hex }} className={`w-10 h-10 rounded-full transition-transform hover:scale-110 ${accent.name === c.name ? 'ring-2 ring-offset-2 ring-accent scale-110' : ''}`} />
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                )}
                                {steps[step].id === 'currency' && (
                                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                                        {CURRENCIES.map(c => (
                                            <button key={c} onClick={() => setCurrency(c)} className={`p-3 border rounded-xl font-bold transition-all ${currency === c ? 'border-accent bg-accent/5 ring-1 ring-accent' : 'hover:border-foreground/20'}`}>
                                                {c}
                                            </button>
                                        ))}
                                    </div>
                                )}
                                {steps[step].id === 'budget' && (
                                    <div className="space-y-4 text-center">
                                         <div className="text-5xl font-bold text-accent mb-6">{currency}</div>
                                         <Input type="number" placeholder="Monthly Budget Amount" value={budget} onChange={e => setBudget(e.target.value)} className="text-center text-xl py-6" autoFocus />
                                         <p className="text-sm text-muted-foreground">You can change this anytime.</p>
                                    </div>
                                )}
                            </motion.div>
                        </AnimatePresence>
                    </CardContent>
                    
                    <div className="p-8 pt-0 flex justify-between">
                        <Button variant="ghost" onClick={() => setStep(s => Math.max(0, s - 1))} disabled={step === 0}>
                            <ArrowLeft className="mr-2 w-4 h-4"/> Back
                        </Button>
                        <Button onClick={() => step < steps.length - 1 ? setStep(s => s + 1) : handleFinish()} className="px-8">
                            {step < steps.length - 1 ? 'Next' : 'Get Started'} <ArrowRight className="ml-2 w-4 h-4"/>
                        </Button>
                    </div>
                </Card>
            </div>
        </div>
    );
};

export default OnboardingPage;