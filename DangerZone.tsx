import React, { useState } from 'react';
import { useAppContext } from '../../hooks/useAppContext';
import { Card, CardContent, Button, CardDescription, Modal, CardHeader, CardTitle, PasswordInput } from '../../components/UI';
import { AlertTriangle, RefreshCw, UserX, Loader2 } from 'lucide-react';
import * as db from '../../utils/db';

const DangerZoneSettings: React.FC = () => {
    const { addToast, user, reauthenticate, providerId, logout } = useAppContext();
    const [modalAction, setModalAction] = useState<'reset' | 'delete' | null>(null);
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const openModal = (action: 'reset' | 'delete') => {
        setError('');
        setPassword('');
        setIsLoading(false);
        setModalAction(action);
    };

    const closeModal = () => !isLoading && setModalAction(null);

    const handleConfirm = async () => {
        if (!user) return;
        
        setError('');
        
        if (providerId === 'password' && !password) {
            return setError('Password is required for verification.');
        }

        setIsLoading(true);
        try {
            await reauthenticate(password);

            if (modalAction === 'reset') {
                await db.dbResetUserData(user.uid);
                addToast('App data has been reset.', 'info');
                setTimeout(() => window.location.assign('/'), 1500);
            } else if (modalAction === 'delete') {
                await db.dbDeleteUserAndData(user.uid);
                await logout(); // Force clear local auth state
                addToast('Account deleted successfully.', 'info');
                // Use assign('/') to force a full, clean navigation to the root. This is more reliable
                // than reload() for clearing all state and mimics the working reset functionality,
                // ensuring a fresh start for a new user session.
                setTimeout(() => window.location.assign('/'), 1500);
            }
        } catch (e: any) {
             if (e.code === 'auth/wrong-password') {
                setError('Incorrect password. Please try again.');
            } else if (e.code === 'auth/cancelled-popup-request' || e.code === 'auth/popup-closed-by-user') {
                setError('Re-authentication cancelled.');
            } else {
                setError('An error occurred. Please try again.');
                addToast('An error occurred. Please try again.', 'error');
            }
            console.error(e);
        } finally {
            setIsLoading(false);
        }
    };
    
    const modalTitle = modalAction === 'reset' ? 'Confirm Data Reset' : 'Confirm Account Deletion';
    const modalDescription = modalAction === 'reset' 
        ? 'This permanently deletes all transactions, budgets, and goals. Your account will remain.'
        : 'This permanently deletes your account and all associated data. This action is irreversible.';
    const buttonText = modalAction === 'reset' ? 'Yes, reset my data' : 'Yes, delete my account';

    return (
        <>
            <Card className="border-red-500">
                <CardHeader>
                    <CardTitle>Danger Zone</CardTitle>
                    <CardDescription>These actions are permanent and cannot be undone.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="flex justify-between items-center p-4 rounded-lg bg-red-500/10">
                        <div>
                            <h4 className="font-semibold">Reset App Data</h4>
                            <CardDescription className="text-red-600/90">Delete all transactions, budgets, and goals.</CardDescription>
                        </div>
                        <Button variant="destructive" onClick={() => openModal('reset')}>
                            <RefreshCw className="mr-2 h-4 w-4"/> Reset
                        </Button>
                    </div>
                    <div className="flex justify-between items-center p-4 rounded-lg bg-red-500/10">
                        <div>
                            <h4 className="font-semibold">Delete Account</h4>
                            <CardDescription className="text-red-600/90">Permanently delete your account and all data.</CardDescription>
                        </div>
                        <Button variant="destructive" onClick={() => openModal('delete')}>
                            <UserX className="mr-2 h-4 w-4"/> Delete
                        </Button>
                    </div>
                </CardContent>
            </Card>

            <Modal isOpen={!!modalAction} onClose={closeModal} title={modalTitle}>
                <div className="space-y-4">
                    <div className="flex items-start gap-4 p-4 rounded-lg bg-red-500/10">
                        <AlertTriangle className="w-8 h-8 text-red-500 mt-1 shrink-0" />
                        <p className="text-sm text-red-600/90 font-medium">{modalDescription}</p>
                    </div>
                     <div>
                         <p className="text-sm text-center text-muted-foreground">To confirm, please verify your identity.</p>
                         {providerId === 'password' && (
                             <PasswordInput
                                 className="mt-2"
                                 placeholder="Enter your password"
                                 value={password}
                                 onChange={e => setPassword(e.target.value)}
                                 autoFocus
                             />
                         )}
                        {error && <p className="mt-2 text-sm text-center text-red-500">{error}</p>}
                    </div>
                    <div className="flex justify-end gap-2">
                        <Button variant="secondary" onClick={closeModal} disabled={isLoading}>Cancel</Button>
                        <Button variant="destructive" onClick={handleConfirm} disabled={isLoading}>
                            {isLoading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Processing...</> : buttonText}
                        </Button>
                    </div>
                </div>
            </Modal>
        </>
    );
};

export default DangerZoneSettings;