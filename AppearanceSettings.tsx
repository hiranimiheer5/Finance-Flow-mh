import React from 'react';
import { useAppContext } from '../../hooks/useAppContext';
import { Card, CardContent, Button, CardHeader, CardTitle, CardDescription } from '../../components/UI';
import { ACCENT_COLOURS } from '../../constants';
import { Sun, Moon, Check } from 'lucide-react';
import type { Theme } from '../../types';
import { motion } from 'framer-motion';

const AppearanceSettings: React.FC = () => {
    const { settings, updateSettings } = useAppContext();

    if (!settings) return null;

    return (
        <Card>
            <CardHeader>
                <CardTitle>Appearance</CardTitle>
                <CardDescription>Personalise the look and feel of your app.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-8">
                <div>
                    <label className="font-medium text-card-foreground">Theme</label>
                    <p className="text-sm text-muted-foreground">Switch between light and dark mode.</p>
                    <div className="grid grid-cols-2 gap-4 mt-2">
                        <Button variant={settings.theme === 'light' ? 'primary' : 'outline'} onClick={() => updateSettings({ theme: 'light' })} className="h-24 flex-col gap-2">
                            <Sun className="w-8 h-8" /> Light
                        </Button>
                        <Button variant={settings.theme === 'dark' ? 'primary' : 'outline'} onClick={() => updateSettings({ theme: 'dark' })} className="h-24 flex-col gap-2">
                            <Moon className="w-8 h-8" /> Dark
                        </Button>
                    </div>
                </div>
                <div className="border-t border-border" />
                <div>
                    <label className="font-medium text-card-foreground">Accent Colour</label>
                    <p className="text-sm text-muted-foreground">Select a colour that pops for you.</p>
                    <div className="flex flex-wrap gap-4 mt-4">
                        {ACCENT_COLOURS.map(colour => (
                            <motion.button
                                key={colour.name}
                                whileHover={{ scale: 1.1 }}
                                whileTap={{ scale: 0.9 }}
                                onClick={() => updateSettings({ accentColourName: colour.name })}
                                style={{ backgroundColor: colour.hex }}
                                className={`w-12 h-12 rounded-full flex items-center justify-center transition-transform focus:outline-none ${settings.accentColourName === colour.name ? 'ring-2 ring-offset-2 ring-offset-background ring-accent' : ''}`}
                                aria-label={`Select ${colour.name} accent colour`}
                            >
                               {settings.accentColourName === colour.name && <Check className="w-6 h-6 text-white" />}
                            </motion.button>
                        ))}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};

export default AppearanceSettings;