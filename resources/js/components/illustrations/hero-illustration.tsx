import { cn } from '@/lib/utils';
import type { IllustrationProps } from './types';

// The two-sided match: an open book (the tuition request) reaching toward a
// graduation cap (the tutor), connected by a small arc of dots. Colour is
// driven by the wrapping element's text-{brand|gold|ink}-NNN class via
// currentColor; the gold accents are fixed to the brand accent token rather
// than parent-controlled, matching how gold is used as a constant accent
// everywhere else on the site.
export function HeroIllustration({ className }: IllustrationProps) {
    return (
        <svg
            viewBox="0 0 560 420"
            fill="none"
            aria-hidden="true"
            className={cn('text-brand-700', className)}
        >
            <rect
                x="40"
                y="90"
                width="260"
                height="200"
                rx="24"
                fill="var(--color-brand-50)"
            />
            <rect
                x="320"
                y="110"
                width="200"
                height="180"
                rx="24"
                fill="var(--color-gold-50)"
            />

            {/* Open book */}
            <rect
                x="165"
                y="140"
                width="10"
                height="140"
                rx="2"
                fill="currentColor"
            />
            <polygon
                points="170,140 70,160 70,300 170,280"
                fill="white"
                stroke="currentColor"
                strokeWidth="4"
            />
            <polygon
                points="170,140 270,160 270,300 170,280"
                fill="white"
                stroke="currentColor"
                strokeWidth="4"
            />
            <rect
                x="90"
                y="190"
                width="60"
                height="6"
                rx="3"
                fill="currentColor"
                opacity="0.5"
            />
            <rect
                x="90"
                y="212"
                width="60"
                height="6"
                rx="3"
                fill="currentColor"
                opacity="0.5"
            />
            <rect
                x="190"
                y="190"
                width="60"
                height="6"
                rx="3"
                fill="currentColor"
                opacity="0.5"
            />
            <rect
                x="190"
                y="212"
                width="60"
                height="6"
                rx="3"
                fill="currentColor"
                opacity="0.5"
            />

            {/* Graduation cap */}
            <rect
                x="380"
                y="250"
                width="120"
                height="50"
                rx="10"
                fill="currentColor"
            />
            <polygon
                points="440,190 520,225 440,260 360,225"
                fill="currentColor"
            />
            <line
                x1="440"
                y1="225"
                x2="460"
                y2="290"
                stroke="var(--color-gold-500)"
                strokeWidth="4"
            />
            <circle cx="460" cy="295" r="8" fill="var(--color-gold-500)" />

            {/* Connecting dots */}
            <circle cx="295" cy="232" r="6" fill="currentColor" opacity="0.4" />
            <circle cx="315" cy="212" r="6" fill="currentColor" opacity="0.6" />
            <circle cx="335" cy="200" r="6" fill="currentColor" opacity="0.8" />

            {/* Accent star */}
            <polygon
                points="500,150 507,166 524,166 511,177 516,193 500,183 484,193 489,177 476,166 493,166"
                fill="var(--color-gold-500)"
            />
        </svg>
    );
}
