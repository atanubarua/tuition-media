import type { SVGAttributes } from 'react';

// Faruqe Sir · Tuition Media — "Open Book F" mark.
// Self-contained, full-color logo (rounded tile + two book pages).
export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    return (
        <svg
            viewBox="0 0 64 64"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            {...props}
        >
            <rect
                width="64"
                height="64"
                rx="15"
                fill="var(--color-brand-900)"
            />
            <path
                d="M14 20c6-3 11-3 18 0v26c-7-3-12-3-18 0V20Z"
                fill="#ffffff"
            />
            <path
                d="M50 20c-6-3-11-3-18 0v26c7-3 12-3 18 0V20Z"
                fill="var(--color-gold-500)"
            />
            <rect
                x="20"
                y="26"
                width="9"
                height="3"
                rx="1.5"
                fill="var(--color-brand-900)"
            />
            <rect
                x="20"
                y="33"
                width="6"
                height="3"
                rx="1.5"
                fill="var(--color-brand-900)"
            />
        </svg>
    );
}
