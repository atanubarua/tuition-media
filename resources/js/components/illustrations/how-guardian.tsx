import { cn } from '@/lib/utils';
import type { IllustrationProps } from './types';

// A request form with a profile badge, for the guardian side of the
// how-it-works section — "posting a request".
export function HowGuardian({ className }: IllustrationProps) {
    return (
        <svg
            viewBox="0 0 320 280"
            fill="none"
            aria-hidden="true"
            className={cn('text-brand-700', className)}
        >
            <rect
                x="20"
                y="20"
                width="280"
                height="240"
                rx="24"
                fill="var(--color-brand-50)"
            />

            <rect
                x="60"
                y="60"
                width="160"
                height="160"
                rx="16"
                fill="white"
                stroke="currentColor"
                strokeWidth="4"
            />
            <rect
                x="85"
                y="95"
                width="110"
                height="12"
                rx="6"
                fill="currentColor"
                opacity="0.5"
            />
            <rect
                x="85"
                y="125"
                width="110"
                height="12"
                rx="6"
                fill="currentColor"
                opacity="0.5"
            />
            <rect
                x="85"
                y="155"
                width="70"
                height="12"
                rx="6"
                fill="currentColor"
                opacity="0.5"
            />
            <rect
                x="85"
                y="185"
                width="110"
                height="24"
                rx="12"
                fill="var(--color-gold-500)"
            />

            <circle cx="235" cy="75" r="28" fill="currentColor" />
            <circle cx="235" cy="65" r="8" fill="white" />
            <rect x="221" y="76" width="28" height="16" rx="8" fill="white" />
        </svg>
    );
}
