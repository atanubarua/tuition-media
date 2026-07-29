import { cn } from '@/lib/utils';
import type { IllustrationProps } from './types';

// Stacked blocks + a pencil, for the "Primary" academic-level tile.
export function CategoryPrimary({ className }: IllustrationProps) {
    return (
        <svg
            viewBox="0 0 240 240"
            fill="none"
            aria-hidden="true"
            className={cn('text-brand-700', className)}
        >
            <circle cx="120" cy="120" r="110" fill="var(--color-brand-50)" />

            <rect
                x="60"
                y="150"
                width="120"
                height="40"
                rx="8"
                fill="currentColor"
            />
            <rect
                x="75"
                y="105"
                width="90"
                height="40"
                rx="8"
                fill="currentColor"
                opacity="0.85"
            />
            <rect
                x="90"
                y="60"
                width="60"
                height="40"
                rx="8"
                fill="currentColor"
                opacity="0.7"
            />

            <rect
                x="185"
                y="40"
                width="16"
                height="90"
                rx="4"
                fill="var(--color-gold-500)"
                transform="rotate(25 193 85)"
            />
            <polygon
                points="205,115 225,115 215,135"
                fill="var(--color-gold-500)"
            />
            <rect
                x="185"
                y="35"
                width="16"
                height="14"
                rx="3"
                fill="var(--color-ink-300)"
            />
        </svg>
    );
}
