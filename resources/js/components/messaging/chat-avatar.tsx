import type { ReactNode } from 'react';

const PALETTE = [
    'bg-rose-500',
    'bg-orange-500',
    'bg-amber-500',
    'bg-emerald-500',
    'bg-teal-500',
    'bg-sky-500',
    'bg-indigo-500',
    'bg-violet-500',
    'bg-fuchsia-500',
];

function initials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);

    if (parts.length === 0) {
        return '?';
    }

    if (parts.length === 1) {
        return parts[0].slice(0, 2).toUpperCase();
    }

    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function colorFor(name: string): string {
    let hash = 0;

    for (let i = 0; i < name.length; i++) {
        hash = (hash * 31 + name.charCodeAt(i)) & 0xffffffff;
    }

    return PALETTE[Math.abs(hash) % PALETTE.length];
}

type Props = {
    name: string;
    size?: 'sm' | 'md';
    /** Render a custom node (e.g. an icon) instead of initials. */
    icon?: ReactNode;
    className?: string;
};

export function ChatAvatar({ name, size = 'md', icon, className = '' }: Props) {
    const sizeClass = size === 'sm' ? 'h-8 w-8 text-xs' : 'h-9 w-9 text-sm';

    return (
        <span
            className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ${
                icon ? 'bg-brand-700' : colorFor(name)
            } ${sizeClass} ${className}`}
            aria-hidden="true"
        >
            {icon ?? initials(name)}
        </span>
    );
}
