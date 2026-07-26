import { cn } from '@/lib/utils';
import type { IllustrationProps } from './types';

// A magnifying glass over a grid of listing cards, for the tutor side of the
// how-it-works section — "browsing and applying".
export function HowTutor({ className }: IllustrationProps) {
    return (
        <svg
            viewBox="0 0 320 280"
            fill="none"
            aria-hidden="true"
            className={cn('text-gold-700', className)}
        >
            <rect
                x="20"
                y="20"
                width="280"
                height="240"
                rx="24"
                fill="var(--color-gold-50)"
            />

            <rect
                x="50"
                y="55"
                width="90"
                height="60"
                rx="10"
                fill="white"
                stroke="currentColor"
                strokeWidth="3"
            />
            <rect
                x="155"
                y="55"
                width="90"
                height="60"
                rx="10"
                fill="white"
                stroke="currentColor"
                strokeWidth="3"
            />
            <rect
                x="50"
                y="130"
                width="90"
                height="60"
                rx="10"
                fill="white"
                stroke="currentColor"
                strokeWidth="3"
            />
            <rect
                x="155"
                y="130"
                width="90"
                height="60"
                rx="10"
                fill="white"
                stroke="currentColor"
                strokeWidth="3"
            />
            <rect
                x="65"
                y="75"
                width="50"
                height="8"
                rx="4"
                fill="currentColor"
                opacity="0.4"
            />

            <circle
                cx="190"
                cy="180"
                r="34"
                fill="none"
                stroke="currentColor"
                strokeWidth="8"
            />
            <rect
                x="210"
                y="205"
                width="14"
                height="45"
                rx="7"
                fill="currentColor"
                transform="rotate(45 217 205)"
            />
            <path
                d="M175,180 l10,10 l20,-20"
                stroke="var(--color-brand-700)"
                strokeWidth="5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}
