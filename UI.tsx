import React, { forwardRef, useState, useEffect } from 'react';
import { motion, AnimatePresence, HTMLMotionProps } from 'framer-motion';
import { useAppContext } from '../hooks/useAppContext';
import { X, Eye, EyeOff, Check, AlertCircle, Info, ChevronDown } from 'lucide-react';

// --- Types ---

interface ButtonProps extends HTMLMotionProps<'button'> {
    variant?: 'primary' | 'secondary' | 'ghost' | 'destructive' | 'outline' | 'glass';
    size?: 'default' | 'sm' | 'lg' | 'icon';
    children?: React.ReactNode;
    className?: string;
    loading?: boolean;
}

// --- Components ---

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
    ({ className, variant = 'primary', size = 'default', children, loading, ...props }, ref) => {
        const variants = {
            primary: 'bg-accent text-accent-foreground shadow-lg shadow-accent/20 hover:bg-accent/90',
            secondary: 'bg-muted text-foreground hover:bg-muted/80',
            ghost: 'hover:bg-accent/10 hover:text-accent',
            destructive: 'bg-red-500/10 text-red-600 border border-red-500/20 hover:bg-red-500/20',
            outline: 'border border-border bg-transparent hover:bg-muted',
            glass: 'glass text-foreground hover:bg-white/20 dark:hover:bg-white/10'
        };
        const sizes = {
            default: 'h-10 px-4 py-2 text-sm',
            sm: 'h-8 rounded-md px-3 text-xs',
            lg: 'h-12 rounded-xl px-8 text-base',
            icon: 'h-10 w-10',
        };
        
        return (
            <motion.button
                ref={ref}
                whileHover={{ scale: 1.02, y: -1 }}
                whileTap={{ scale: 0.98, y: 0 }}
                className={`relative inline-flex items-center justify-center font-semibold transition-all rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50 disabled:pointer-events-none ${variants[variant]} ${sizes[size]} ${className || ''}`}
                disabled={loading || props.disabled}
                {...props}
            >
                {loading ? (
                   <motion.div 
                        animate={{ rotate: 360 }}
                        transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                        className="w-5 h-5 border-2 border-current border-t-transparent rounded-full mr-2"
                   />
                ) : null}
                {children}
            </motion.button>
        );
    }
);

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
    ({ className, ...props }, ref) => {
        return (
            <motion.div whileFocus={{ scale: 1.01 }} className="relative w-full">
                <input
                    className={`flex h-12 w-full rounded-xl border border-border bg-card/50 px-4 py-2 text-sm backdrop-blur-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:border-transparent disabled:cursor-not-allowed disabled:opacity-50 transition-all shadow-sm ${className}`}
                    ref={ref}
                    {...props}
                />
            </motion.div>
        );
    }
);

export const Select = forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
    ({ className, children, ...props }, ref) => {
        return (
            <div className="relative">
                <select
                    className={`flex h-12 w-full appearance-none rounded-xl border border-border bg-card/50 px-4 py-2 text-sm backdrop-blur-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:border-transparent disabled:cursor-not-allowed disabled:opacity-50 transition-all shadow-sm ${className}`}
                    ref={ref}
                    {...props}
                >
                    {children}
                </select>
                <ChevronDown className="absolute right-3 top-3.5 h-5 w-5 opacity-50 pointer-events-none" />
            </div>
        );
    }
);

export const PasswordInput = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
    ({ className, ...props }, ref) => {
        const [showPassword, setShowPassword] = useState(false);
        return (
            <div className="relative">
                <Input
                    type={showPassword ? 'text' : 'password'}
                    className={`pr-10 ${className}`}
                    ref={ref}
                    {...props}
                />
                <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 flex items-center justify-center w-10 text-muted-foreground hover:text-foreground transition-colors"
                >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
            </div>
        );
    }
);

export const Card = forwardRef<HTMLDivElement, HTMLMotionProps<'div'>>(({ children, className, ...props }, ref) => {
    return (
        <motion.div 
            ref={ref} 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={`glass-card rounded-2xl shadow-sm ${className}`} 
            {...props}
        >
            {children}
        </motion.div>
    );
});

export const CardHeader: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
    <div className={`flex flex-col space-y-1.5 p-6 pb-4 ${className}`}>{children}</div>
);
export const CardTitle: React.FC<React.ComponentProps<'h3'>> = ({ children, className, ...props }) => (
    <h3 className={`text-xl font-bold leading-none tracking-tight ${className}`} {...props}>{children}</h3>
);
export const CardDescription: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
    <p className={`text-sm text-muted-foreground font-medium ${className}`}>{children}</p>
);
export const CardContent: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
    <div className={`p-6 pt-0 ${className}`}>{children}</div>
);

export const Badge: React.FC<{ children: React.ReactNode; variant?: 'default' | 'outline' | 'secondary' | 'accent' | 'success' | 'danger'; className?: string }> = ({ children, variant = 'default', className }) => {
    const variants = {
        default: 'bg-primary text-primary-foreground',
        secondary: 'bg-muted text-foreground',
        outline: 'text-foreground border border-border',
        accent: 'bg-accent text-white shadow-lg shadow-accent/25',
        success: 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20',
        danger: 'bg-rose-500/10 text-rose-600 border border-rose-500/20'
    };
    return (
        <div className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${variants[variant]} ${className}`}>
            {children}
        </div>
    );
}

export const ProgressBar: React.FC<{ value: number; className?: string }> = ({ value, className }) => {
    const progress = Math.min(Math.max(value, 0), 100);
    return (
        <div className={`relative h-2 w-full overflow-hidden rounded-full bg-muted/50 ${className}`}>
            <motion.div
                className={`h-full w-full flex-1 bg-gradient-to-r from-accent to-accent/80`}
                initial={{ width: '0%' }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
            />
        </div>
    );
};

export const Toaster: React.FC = () => {
    const { toasts } = useAppContext();
    return (
        <div aria-live="assertive" className="fixed top-0 right-0 z-[100] flex flex-col items-end gap-2 p-4 sm:p-6 pointer-events-none">
            <AnimatePresence mode="popLayout">
                {toasts.map(toast => (
                    <Toast key={toast.id} {...toast} />
                ))}
            </AnimatePresence>
        </div>
    );
};

const Toast: React.FC<import('../types').ToastInfo> = ({ id, message, type, achievement }) => {
    const { removeToast } = useAppContext();
    useEffect(() => {
        const timer = setTimeout(() => removeToast(id), 5000);
        return () => clearTimeout(timer);
    }, [id, removeToast]);
    
    const colors = {
        success: 'bg-emerald-500 text-white',
        error: 'bg-rose-500 text-white',
        info: 'bg-blue-500 text-white',
        achievement: 'bg-amber-500 text-white'
    };
    
    const icons = {
        success: <Check className="w-5 h-5" />,
        error: <AlertCircle className="w-5 h-5" />,
        info: <Info className="w-5 h-5" />,
        achievement: achievement?.icon ? <achievement.icon className="w-5 h-5" /> : <Info className="w-5 h-5" />
    };

    return (
        <motion.div
            layout
            initial={{ opacity: 0, x: 50, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 20, scale: 0.9 }}
            className="pointer-events-auto relative flex w-full max-w-sm items-center gap-4 rounded-2xl bg-card/95 border border-border p-4 shadow-xl backdrop-blur-md overflow-hidden"
        >
            <div className={`absolute left-0 top-0 bottom-0 w-1 ${colors[type]}`} />
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${colors[type]} bg-opacity-20 text-${type === 'achievement' ? 'amber' : type === 'success' ? 'emerald' : type === 'error' ? 'rose' : 'blue'}-600`}>
                {icons[type]}
            </div>
            <div className="flex-1 min-w-0">
                 {type === 'achievement' ? (
                     <>
                        <p className="text-xs font-bold uppercase tracking-wider text-accent">Unlocked!</p>
                        <p className="font-semibold text-foreground truncate">{achievement?.name}</p>
                     </>
                 ) : (
                    <p className="text-sm font-medium text-foreground">{message}</p>
                 )}
            </div>
            <button onClick={() => removeToast(id)} className="shrink-0 rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground">
                <X className="h-4 w-4" />
            </button>
        </motion.div>
    );
};

export const Modal: React.FC<{ isOpen: boolean; onClose: () => void; title: string; children: React.ReactNode }> = ({ isOpen, onClose, title, children }) => {
    useEffect(() => {
        const handleEsc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
        window.addEventListener('keydown', handleEsc);
        return () => window.removeEventListener('keydown', handleEsc);
    }, [onClose]);

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                     <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                    />
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        transition={{ type: 'spring', duration: 0.5, bounce: 0.3 }}
                        className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-border bg-card shadow-2xl"
                    >
                        <div className="flex items-center justify-between border-b border-border p-6 bg-muted/30">
                            <h3 className="text-xl font-bold">{title}</h3>
                            <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full h-8 w-8">
                                <X className="h-4 w-4" />
                            </Button>
                        </div>
                        <div className="p-6">{children}</div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};