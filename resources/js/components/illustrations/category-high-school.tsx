import { cn } from '@/lib/utils';
import type { IllustrationProps } from './types';

// Open book + a set-square, for the "High School" academic-level tile.
export function CategoryHighSchool({ className }: IllustrationProps) {
    return (
        <svg
            viewBox="0 0 240 240"
            fill="none"
            aria-hidden="true"
            className={cn('text-brand-700', className)}
        >
            <circle cx="120" cy="120" r="110" fill="var(--color-brand-50)" />

            <rect
                x="115"
                y="70"
                width="10"
                height="110"
                rx="2"
                fill="currentColor"
            />
            <polygon
                points="115,70 55,85 55,190 115,175"
                fill="white"
                stroke="currentColor"
                strokeWidth="4"
            />
            <polygon
                points="115,70 175,85 175,190 115,175"
                fill="white"
                stroke="currentColor"
                strokeWidth="4"
            />
            <rect
                x="70"
                y="115"
                width="35"
                height="6"
                rx="3"
                fill="currentColor"
                opacity="0.5"
            />
            <rect
                x="70"
                y="135"
                width="35"
                height="6"
                rx="3"
                fill="currentColor"
                opacity="0.5"
            />
            <rect
                x="125"
                y="115"
                width="35"
                height="6"
                rx="3"
                fill="currentColor"
                opacity="0.5"
            />

            <polygon
                points="150,150 210,150 210,210"
                fill="var(--color-gold-500)"
                opacity="0.85"
            />
            <circle cx="195" cy="70" r="10" fill="var(--color-gold-500)" />
        </svg>
    );
}
