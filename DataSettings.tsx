import React, { useRef, useState } from 'react';
import { useAppContext } from '../../hooks/useAppContext';
import { Card, CardContent, Button, CardDescription, Modal, PasswordInput, CardHeader, CardTitle } from '../../components/UI';
import { Download, Upload, ShieldCheck, FileWarning, Loader2 } from 'lucide-react';
import type { BackupData } from '../../types';
import { encryptData, decryptData } from '../../utils/crypto';
import * as db from '../../utils/db';

type ModalState = null | 'encrypt' | 'decrypt';
type DecryptStep = 'password' | 'confirm';

const DataSettings: React.FC = () => {
    const { addToast, user, settings, transactions, budgets, savingGoals, recurringTransactions, restoreData, updateUserStats } = useAppContext();
    const backupInputRef = useRef<HTMLInputElement>(null);
    const [modalState, setModalState] = useState<ModalState>(null);
    const [decryptStep, setDecryptStep] = useState<DecryptStep>('password');

    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [passwordError, setPasswordError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    
    const [fileToRestore, setFileToRestore] = useState<File | null>(null);
    const [restoredData, setRestoredData] = useState<BackupData | null>(null);

    const closeModal = () => {
        setModalState(null);
        setPassword('');
        setConfirmPassword('');
        setPasswordError('');
        setFileToRestore(null);
        setRestoredData(null);
        setDecryptStep('password');
        if (backupInputRef.current) backupInputRef.current.value = "";
    };

    const handleUserClose = () => {
        if (isLoading) return;
        closeModal();
    };

    const handleCreateBackup = async () => {
        setPasswordError('');
        if (password.length < 8) {
            return setPasswordError('Password must be at least 8 characters.');
        }
        if (password !== confirmPassword) {
            return setPasswordError('Passwords do not match.');
        }
        
        setIsLoading(true);
        addToast('Encrypting your data...', 'info');
        
        try {
            if (!settings || !user) throw new Error("User data not fully loaded.");
            
            const { userId, ...settingsToSave } = settings;
            const unlockedAchievementsSnap = await db.dbGetUnlockedAchievements(user.uid);
            const unlockedAchievements = unlockedAchievementsSnap.exists() ? unlockedAchievementsSnap.data().unlocked : [];

            const dataToBackup: BackupData = {
                settings: settingsToSave,
                transactions: transactions.map(({ id, userId, ...rest }) => rest),
                budgets: budgets.map(({ id, userId, ...rest }) => rest),
                savingGoals: savingGoals.map(({ id, userId, ...rest }) => rest),
                recurringTransactions: recurringTransactions.map(({ id, userId, ...rest }) => rest),
                unlockedAchievements,
            };

            const encryptedData = await encryptData(JSON.stringify(dataToBackup), password);
            
            const blob = new Blob([encryptedData], { type: 'text/plain' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `FinanceFlow-Vault-${new Date().toISOString().split('T')[0]}.ffvault`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(a.href);
            
            addToast('Secure backup downloaded!', 'success');
            await updateUserStats({ backupsCreated: 1 });
            closeModal();
        } catch (error) {
            addToast(error instanceof Error ? error.message : 'Failed to create backup.', 'error');
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            if (!file.name.endsWith('.ffvault')) {
                return addToast('Invalid file. Please select a .ffvault file.', 'error');
            }
            setFileToRestore(file);
            setModalState('decrypt');
        }
    };
    
    const handleDecryptAndVerify = async () => {
        if (!fileToRestore || !password) return;
        setIsLoading(true);
        setPasswordError('');
        
        try {
            const encryptedContent = await fileToRestore.text();
            const decryptedJson = await decryptData(encryptedContent, password);
            const data = JSON.parse(decryptedJson);

            if (!data.settings || !Array.isArray(data.transactions)) {
                throw new Error("Backup file is corrupted or invalid.");
            }
            setRestoredData(data);
            setDecryptStep('confirm');
        } catch (error) {
            setPasswordError("Invalid password or corrupted backup file.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleConfirmRestore = async () => {
        if (!restoredData) return;
        setIsLoading(true);
        try {
            await restoreData(restoredData);
            addToast('Data successfully restored!', 'success');
            closeModal();
        } catch (error) {
            addToast('Failed to restore data.', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    const renderModalContent = () => {
        switch (modalState) {
            case 'encrypt':
                return (
                    <div className="space-y-4">
                        <p className="text-sm text-muted-foreground">Create a secure password to encrypt this backup. <span className="font-bold">You must remember this password to restore it.</span> It cannot be recovered.</p>
                        <PasswordInput placeholder="Backup password (min. 8 characters)" value={password} onChange={e => setPassword(e.target.value)} autoFocus />
                        <PasswordInput placeholder="Confirm backup password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} />

                        {passwordError && <p className="text-sm text-red-500">{passwordError}</p>}
                        <Button onClick={handleCreateBackup} disabled={isLoading} className="w-full">
                            {isLoading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin"/> Encrypting...</> : 'Encrypt & Download'}
                        </Button>
                    </div>
                );
            case 'decrypt':
                return decryptStep === 'password' ? (
                     <div className="space-y-4">
                         <p className="text-sm text-muted-foreground">Enter the password for <span className="font-semibold">{fileToRestore?.name}</span> to decrypt its contents.</p>
                         <PasswordInput placeholder="Backup password" value={password} onChange={e => {setPassword(e.target.value); setPasswordError('')}} autoFocus />
                         {passwordError && <p className="text-sm text-red-500">{passwordError}</p>}
                         <Button onClick={handleDecryptAndVerify} disabled={isLoading || !password} className="w-full">
                             {isLoading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin"/> Decrypting...</> : 'Unlock & Verify'}
                         </Button>
                    </div>
                ) : ( 
                    <div className="space-y-4">
                        <div className="p-4 text-center rounded-lg bg-red-500/10">
                            <FileWarning className="w-12 h-12 mx-auto text-red-500" />
                            <h4 className="mt-2 font-bold text-red-500">Overwrite Warning</h4>
                            <p className="text-sm text-red-500/80">Restoring from this backup will permanently delete all current data. This action cannot be undone.</p>
                        </div>
                        {restoredData && (
                            <div>
                                <h4 className="font-semibold">Backup Contents Summary:</h4>
                                <ul className="text-sm list-disc list-inside text-muted-foreground">
                                    <li>{restoredData.transactions.length} Transactions</li>
                                    <li>{restoredData.budgets.length} Budgets</li>
                                    <li>{restoredData.savingGoals.length} Savings Goals</li>
                                    <li>{restoredData.unlockedAchievements?.length || 0} Achievements</li>
                                </ul>
                            </div>
                        )}
                        <div className="flex gap-2">
                            <Button variant="secondary" onClick={handleUserClose} disabled={isLoading} className="w-full">Cancel</Button>
                            <Button variant="destructive" onClick={handleConfirmRestore} disabled={isLoading} className="w-full">
                                {isLoading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin"/> Restoring...</> : 'Confirm & Overwrite'}
                            </Button>
                        </div>
                    </div>
                );
            default: return null;
        }
    };

    const getModalTitle = () => {
        switch (modalState) {
            case 'encrypt': return 'Create Encrypted Backup';
            case 'decrypt': return decryptStep === 'password' ? 'Unlock Backup File' : 'Confirm Data Restore';
            default: return '';
        }
    };

    return (
        <>
            <Card>
                <CardHeader>
                    <CardTitle>Backup & Restore</CardTitle>
                    <CardDescription>Securely save and restore your financial data.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-8">
                    <div className="flex items-start gap-4 p-4 rounded-lg bg-muted">
                        <ShieldCheck className="w-8 h-8 text-accent shrink-0 mt-1" />
                        <div>
                            <h3 className="font-semibold">End-to-End Encrypted</h3>
                            <p className="text-sm text-muted-foreground">Your backup file is encrypted with a password only you know. This password is never stored on our servers and cannot be recovered.</p>
                        </div>
                    </div>
                    
                    <div className="border-t border-border" />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <h3 className="font-medium">Create Backup</h3>
                            <p className="text-sm text-muted-foreground mb-2">Download an encrypted file of your complete application data.</p>
                            <Button onClick={() => setModalState('encrypt')}>
                                <Download className="mr-2 h-4 w-4" /> Create Backup
                            </Button>
                        </div>
                            <div>
                            <h3 className="font-medium">Restore from Backup</h3>
                            <p className="text-sm text-muted-foreground mb-2">This will overwrite all current app data. Use with caution.</p>
                            <Button onClick={() => backupInputRef.current?.click()} variant="outline">
                                <Upload className="mr-2 h-4 w-4" /> Restore Data
                            </Button>
                            <input type="file" ref={backupInputRef} onChange={handleFileSelect} className="hidden" accept=".ffvault" />
                        </div>
                    </div>
                </CardContent>
            </Card>
            
            <Modal isOpen={!!modalState} onClose={handleUserClose} title={getModalTitle()}>
                {renderModalContent()}
            </Modal>
        </>
    );
};

export default DataSettings;