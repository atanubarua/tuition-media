import { cn } from '@/lib/utils';
import type { IllustrationProps } from './types';

// Graduation cap over a book stack, for the "College" academic-level tile.
export function CategoryCollege({ className }: IllustrationProps) {
    return (
        <svg
            viewBox="0 0 240 240"
            fill="none"
            aria-hidden="true"
            className={cn('text-brand-700', className)}
        >
            <circle cx="120" cy="120" r="110" fill="var(--color-gold-50)" />

            <rect
                x="60"
                y="170"
                width="120"
                height="18"
                rx="4"
                fill="currentColor"
                opacity="0.9"
            />
            <rect
                x="70"
                y="150"
                width="100"
                height="18"
                rx="4"
                fill="currentColor"
                opacity="0.75"
            />
            <rect
                x="80"
                y="130"
                width="80"
                height="18"
                rx="4"
                fill="currentColor"
                opacity="0.6"
            />

            <rect
                x="80"
                y="95"
                width="80"
                height="30"
                rx="8"
                fill="currentColor"
            />
            <polygon points="120,50 180,80 120,110 60,80" fill="currentColor" />
            <line
                x1="120"
                y1="80"
                x2="140"
                y2="115"
                stroke="var(--color-brand-800)"
                strokeWidth="4"
            />
            <circle cx="140" cy="120" r="7" fill="var(--color-brand-800)" />
        </svg>
    );
}
