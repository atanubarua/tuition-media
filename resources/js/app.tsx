import { createInertiaApp } from '@inertiajs/react';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initializeTheme } from '@/hooks/use-appearance';
import AppLayout from '@/layouts/app-layout';
import AuthIllustratedLayout from '@/layouts/auth-illustrated-layout';
import AuthLayout from '@/layouts/auth-layout';
import SettingsLayout from '@/layouts/settings/layout';
import { armNotificationSound } from '@/lib/notification-sound';

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    layout: (name) => {
        switch (true) {
            case name === 'welcome':
            case name === 'design-system':
            case name === 'static-page':
            case name === 'FindTutors':
            case name.startsWith('tuition-jobs/'):
            case name.startsWith('tuition-posts/'):
            case name.startsWith('tutors/'):
                return null;
            case name === 'auth/login':
            case name === 'auth/register':
                return AuthIllustratedLayout;
            case name.startsWith('auth/'):
                return AuthLayout;
            case name.startsWith('settings/'):
                return [AppLayout, SettingsLayout];
            default:
                return AppLayout;
        }
    },
    strictMode: true,
    withApp(app) {
        return (
            <TooltipProvider delayDuration={0}>
                {app}
                <Toaster />
            </TooltipProvider>
        );
    },
    progress: {
        // Keep in sync with --color-brand-600 in resources/css/app.css.
        // This is a JS string outside CSS, so it can't read the token.
        color: '#008885',
    },
});

// This will set light / dark mode on load...
initializeTheme();

// Unlock the notification chime on the first user interaction.
armNotificationSound();

// Register the service worker that handles background push notifications.
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').catch(() => {
            // Registration failures are non-fatal; push simply stays unavailable.
        });
    });
}
