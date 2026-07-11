import { router, usePage } from '@inertiajs/react';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { toast } from 'sonner';
import { playNotificationSound } from '@/lib/notification-sound';

type Counts = { messages: number; notifications: number };

const CountsContext = createContext<Counts | null>(null);

const POLL_INTERVAL_MS = 20000;

type SharedProps = {
    unread_messages_count?: number;
    unread_notifications_count?: number;
    auth?: { user?: { role?: string } | null };
};

/**
 * Polls the lightweight `/unread-counts` JSON endpoint to keep the sidebar badge
 * and notification bell live on every authenticated route — without the cost of
 * a full Inertia reload each tick. Also chimes + toasts when unread messages rise.
 */
export function UnreadCountsProvider({ children }: { children: ReactNode }) {
    const { props } = usePage<SharedProps>();
    const seedMessages = props.unread_messages_count ?? 0;
    const seedNotifications = props.unread_notifications_count ?? 0;
    const role = props.auth?.user?.role;

    const [counts, setCounts] = useState<Counts>({
        messages: seedMessages,
        notifications: seedNotifications,
    });
    const [seed, setSeed] = useState<Counts>({
        messages: seedMessages,
        notifications: seedNotifications,
    });

    // Reset to the server value when a real Inertia navigation delivers fresh
    // shared props (e.g. opening a thread marks it read). This render-time reset
    // is React's sanctioned alternative to a setState-in-effect.
    if (
        seed.messages !== seedMessages ||
        seed.notifications !== seedNotifications
    ) {
        setSeed({ messages: seedMessages, notifications: seedNotifications });
        setCounts({ messages: seedMessages, notifications: seedNotifications });
    }

    // Poll the cheap endpoint while the tab is visible.
    useEffect(() => {
        let timer: ReturnType<typeof setInterval> | null = null;

        const poll = async () => {
            try {
                const res = await fetch('/unread-counts', {
                    headers: { Accept: 'application/json' },
                    credentials: 'same-origin',
                });

                if (!res.ok) {
                    return;
                }

                const data = (await res.json()) as Counts;
                setCounts({
                    messages: data.messages ?? 0,
                    notifications: data.notifications ?? 0,
                });
            } catch {
                // Network hiccups are non-fatal; the next tick will retry.
            }
        };

        const start = () => {
            if (!timer) {
                timer = setInterval(poll, POLL_INTERVAL_MS);
            }
        };
        const stop = () => {
            if (timer) {
                clearInterval(timer);
                timer = null;
            }
        };
        const onVisibility = () => {
            if (document.hidden) {
                stop();
            } else {
                void poll();
                start();
            }
        };

        if (!document.hidden) {
            start();
        }

        document.addEventListener('visibilitychange', onVisibility);

        return () => {
            stop();
            document.removeEventListener('visibilitychange', onVisibility);
        };
    }, []);

    // Chime + toast when the unread message count increases (skip initial baseline).
    const prevMessages = useRef<number | null>(null);
    useEffect(() => {
        if (prevMessages.current === null) {
            prevMessages.current = counts.messages;

            return;
        }

        if (counts.messages > prevMessages.current) {
            playNotificationSound();

            const href = role === 'admin' ? '/admin/messages' : '/messages';
            toast('New message', {
                description: 'You have a new message.',
                action: { label: 'Open', onClick: () => router.visit(href) },
            });
        }

        prevMessages.current = counts.messages;
    }, [counts.messages, role]);

    return (
        <CountsContext.Provider value={counts}>
            {children}
        </CountsContext.Provider>
    );
}

/**
 * Read the live unread counts. Outside a provider (e.g. public pages) it falls
 * back to the Inertia shared props so the same components work everywhere.
 */
export function useUnreadCounts(): Counts {
    const ctx = useContext(CountsContext);
    const { props } = usePage<SharedProps>();

    if (ctx) {
        return ctx;
    }

    return {
        messages: props.unread_messages_count ?? 0,
        notifications: props.unread_notifications_count ?? 0,
    };
}
