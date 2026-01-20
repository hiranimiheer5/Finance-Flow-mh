import React, { useState, FormEvent, useEffect } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, Button, Input, Modal, PasswordInput } from '../components/UI';
import { formatDate } from '../utils/formatting';
import { Loader2 } from 'lucide-react';

const ProfilePage: React.FC = () => {
    const { user, updateUser, addToast, settings, reauthenticate, providerId } = useAppContext();
    
    const [isEditing, setIsEditing] = useState(false);
    const [displayName, setDisplayName] = useState('');
    const [email, setEmail] = useState('');

    const [isReauthModalOpen, setReauthModalOpen] = useState(false);
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    
    const dateFormat = settings?.dateFormat || 'MM/DD/YYYY';

    useEffect(() => {
        if (user) {
            setDisplayName(user.displayName || '');
            setEmail(user.email || '');
        }
    }, [user, isEditing]);

    const hasChanges = user ? (displayName !== (user.displayName || '')) || (email !== (user.email || '')) : false;
    const emailChanged = user ? email !== (user.email || '') : false;

    const handleEditClick = () => {
        setIsEditing(true);
    };

    const handleCancelClick = () => {
        setIsEditing(false);
    };

    const handleProfileUpdateSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!hasChanges) {
            setIsEditing(false);
            return;
        }

        if (emailChanged) {
            setReauthModalOpen(true);
        } else {
            setIsLoading(true);
            try {
                await updateUser({ displayName });
                addToast('Profile updated successfully!', 'success');
                setIsEditing(false);
            } catch (err) {
                addToast('Failed to update profile.', 'error');
            } finally {
                setIsLoading(false);
            }
        }
    };
    
    const handleReauthAndSave = async () => {
        setError('');
        if (providerId === 'password' && !password) {
            return setError('Password is required.');
        }

        setIsLoading(true);
        try {
            await reauthenticate(password);
            
            await updateUser({ displayName, email });
            addToast('Profile updated successfully!', 'success');
            
            setReauthModalOpen(false);
            setIsEditing(false);

        } catch (err: any) {
            if (err.code === 'auth/wrong-password') {
                setError('Incorrect password.');
            } else if (err.code === 'auth/cancelled-popup-request' || err.code === 'auth/popup-closed-by-user') {
                setError('Verification cancelled.');
            } else {
                setError('An error occurred. Please try again.');
                console.error(err);
            }
        } finally {
            setIsLoading(false);
            setPassword('');
        }
    };

    return (
        <>
            <div className="space-y-6">
                 <div>
                    <h1 className="text-3xl font-bold">My Profile</h1>
                    <p className="text-muted-foreground">Manage your personal information.</p>
                </div>
                <Card>
                    <CardHeader>
                        <CardTitle>Personal Information</CardTitle>
                        <CardDescription>View and edit your personal details.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {!isEditing ? (
                            <div className="space-y-4">
                                <div>
                                    <label className="text-sm font-medium text-muted-foreground">Display Name</label>
                                    <p className="text-lg">{user?.displayName || 'N/A'}</p>
                                </div>
                                <div>
                                    <label className="text-sm font-medium text-muted-foreground">Email</label>
                                    <p className="text-lg">{user?.email}</p>
                                </div>
                                <div>
                                    <label className="text-sm font-medium text-muted-foreground">Member Since</label>
                                    <p className="text-lg">{user ? formatDate(user.memberSince, dateFormat) : 'N/A'}</p>
                                </div>
                                <Button onClick={handleEditClick}>Edit Profile</Button>
                            </div>
                        ) : (
                            <form onSubmit={handleProfileUpdateSubmit} className="space-y-4">
                                <div>
                                    <label htmlFor="displayName" className="text-sm font-medium">Display Name</label>
                                    <Input id="displayName" value={displayName} onChange={e => setDisplayName(e.target.value)} className="mt-1"/>
                                </div>
                                <div>
                                    <label htmlFor="email" className="text-sm font-medium">Email Address</label>
                                    <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} className="mt-1"/>
                                    {emailChanged && <p className="text-xs text-amber-600 mt-1">Changing your email requires re-authentication.</p>}
                                </div>
                                <div className="flex gap-2">
                                    <Button type="submit" disabled={isLoading || !hasChanges}>
                                        {isLoading && !isReauthModalOpen ? <Loader2 className="w-4 h-4 mr-2 animate-spin"/> : null}
                                        Save Changes
                                    </Button>
                                    <Button variant="secondary" onClick={handleCancelClick} type="button">Cancel</Button>
                                </div>
                            </form>
                        )}
                    </CardContent>
                </Card>
            </div>
            
            <Modal isOpen={isReauthModalOpen} onClose={() => setReauthModalOpen(false)} title="Verify It's You">
                <div className="space-y-4">
                    <p className="text-sm text-muted-foreground">For your security, please verify your identity to change your email address.</p>
                    {providerId === 'password' && (
                        <PasswordInput
                            placeholder="Enter your password"
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            autoFocus
                        />
                    )}
                    {error && <p className="text-sm text-red-500">{error}</p>}
                    <div className="flex justify-end gap-2">
                         <Button variant="secondary" onClick={() => setReauthModalOpen(false)} disabled={isLoading}>Cancel</Button>
                         <Button onClick={handleReauthAndSave} disabled={isLoading}>
                             {isLoading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin"/> Verifying...</> : 'Confirm & Save'}
                         </Button>
                    </div>
                </div>
            </Modal>
        </>
    );
};

export default React.memo(ProfilePage);
