import { cn } from '@/lib/utils';
import type { IllustrationProps } from './types';

// Laurel-flanked medallion, for the "Honours / University" academic-level
// tile — an award/certificate abstraction rather than a literal building.
export function CategoryHonours({ className }: IllustrationProps) {
    return (
        <svg
            viewBox="0 0 240 240"
            fill="none"
            aria-hidden="true"
            className={cn('text-brand-700', className)}
        >
            <circle cx="120" cy="120" r="110" fill="var(--color-brand-50)" />

            <circle cx="120" cy="110" r="42" fill="currentColor" />
            <circle cx="120" cy="110" r="30" fill="white" opacity="0.9" />
            <polygon
                points="120,92 126,105 140,105 129,113 133,127 120,119 107,127 111,113 100,105 114,105"
                fill="var(--color-gold-500)"
            />

            <ellipse
                cx="75"
                cy="140"
                rx="10"
                ry="22"
                fill="currentColor"
                opacity="0.6"
                transform="rotate(-30 75 140)"
            />
            <ellipse
                cx="65"
                cy="165"
                rx="9"
                ry="18"
                fill="currentColor"
                opacity="0.5"
                transform="rotate(-20 65 165)"
            />
            <ellipse
                cx="165"
                cy="140"
                rx="10"
                ry="22"
                fill="currentColor"
                opacity="0.6"
                transform="rotate(30 165 140)"
            />
            <ellipse
                cx="175"
                cy="165"
                rx="9"
                ry="18"
                fill="currentColor"
                opacity="0.5"
                transform="rotate(20 175 165)"
            />

            <polygon
                points="105,150 120,150 112,185"
                fill="var(--color-gold-500)"
            />
            <polygon
                points="120,150 135,150 128,185"
                fill="var(--color-gold-500)"
            />
        </svg>
    );
}
