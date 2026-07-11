import { router } from '@inertiajs/react';
import { useEffect } from 'react';

/**
 * Periodically reload the given Inertia props while the tab is visible.
 * Pauses when the document is hidden and clears on unmount.
 */
export function usePoll(only: string[], intervalMs = 5000): void {
    useEffect(() => {
        let timer: ReturnType<typeof setInterval> | null = null;

        const start = () => {
            if (timer) {
                return;
            }

            timer = setInterval(() => {
                router.reload({ only });
            }, intervalMs);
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
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [intervalMs, only.join(',')]);
}
