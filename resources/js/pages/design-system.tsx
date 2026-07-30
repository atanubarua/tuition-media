import { Head } from '@inertiajs/react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

// Dev-only reference for the Phase 0 design tokens. Everything reads live from
// the CSS custom properties in app.css, so this page can never drift from the
// real values — and it computes WCAG contrast from the browser's own oklch ->
// sRGB conversion, which also surfaces any out-of-gamut ramp step.

type Ramp = { name: string; steps: number[] };

const RAMPS: Ramp[] = [
    {
        name: 'brand',
        steps: [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950],
    },
    {
        name: 'gold',
        steps: [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950],
    },
    {
        name: 'ink',
        steps: [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950],
    },
];

const SEMANTICS = ['money', 'warning', 'danger'] as const;
const FACETS = ['subject', 'location', 'university', 'class'] as const;

const TYPE_STEPS = [
    'text-5xl',
    'text-4xl',
    'text-3xl',
    'text-2xl',
    'text-xl',
    'text-lg',
    'text-base',
    'text-sm',
    'text-xs',
];

function cssVar(name: string): string {
    return getComputedStyle(document.documentElement)
        .getPropertyValue(name)
        .trim();
}

function toRgb(color: string): [number, number, number] {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    if (!ctx) {
        return [0, 0, 0];
    }

    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);

    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;

    return [r, g, b];
}

function hex([r, g, b]: [number, number, number]): string {
    return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
}

function luminance([r, g, b]: [number, number, number]): number {
    const chan = (c: number) => {
        const s = c / 255;

        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };

    return 0.2126 * chan(r) + 0.7152 * chan(g) + 0.0722 * chan(b);
}

function contrast(
    a: [number, number, number],
    b: [number, number, number],
): number {
    const la = luminance(a);
    const lb = luminance(b);
    const lighter = Math.max(la, lb);
    const darker = Math.min(la, lb);

    return (lighter + 0.05) / (darker + 0.05);
}

function ratioLabel(value: number): { text: string; pass: boolean } {
    return { text: value.toFixed(2) + ':1', pass: value >= 4.5 };
}

function measureSwatch(token: string) {
    const rgb = toRgb(cssVar(token));
    const white: [number, number, number] = [255, 255, 255];
    const ink = toRgb(cssVar('--color-ink-900'));

    return {
        hex: hex(rgb),
        onWhite: contrast(rgb, white),
        onInk: contrast(rgb, ink),
    };
}

function Swatch({ token }: { token: string }) {
    // Lazy initializer: the token's computed value never changes after
    // mount, so this measures once on first render rather than via an
    // effect + setState pair.
    const [info] = useState(() => measureSwatch(token));

    return (
        <div className="flex flex-col gap-1">
            <div
                className="flex h-16 items-end justify-between rounded-lg p-1.5 text-[10px]"
                style={{ background: `var(${token})` }}
            >
                <span className="rounded bg-white/85 px-1 font-semibold text-ink-900">
                    W {info.onWhite.toFixed(1)}
                </span>
                <span className="rounded bg-white/85 px-1 font-semibold text-ink-900">
                    K {info.onInk.toFixed(1)}
                </span>
            </div>
            <div className="flex items-center justify-between text-[11px]">
                <span className="font-mono text-ink-600">
                    {token.replace('--color-', '')}
                </span>
                <span className="font-mono text-ink-400">{info.hex}</span>
            </div>
        </div>
    );
}

function ChipContrast({
    label,
    surface,
    ink,
}: {
    label: string;
    surface: string;
    ink: string;
}) {
    const [ratio] = useState(() =>
        contrast(toRgb(cssVar(surface)), toRgb(cssVar(ink))),
    );
    const r = ratioLabel(ratio);

    return (
        <div className="flex items-center gap-2">
            <span
                className="rounded-full px-3 py-1 text-xs font-semibold"
                style={{ background: `var(${surface})`, color: `var(${ink})` }}
            >
                {label}
            </span>
            <span
                className={`font-mono text-[11px] ${r.pass ? 'text-money-ink' : 'text-danger'}`}
            >
                {r.text} {r.pass ? '✓' : '✕'}
            </span>
        </div>
    );
}

function Section({
    title,
    children,
}: {
    title: string;
    children: React.ReactNode;
}) {
    return (
        <section className="space-y-4">
            <h2 className="text-2xl font-bold text-ink-900">{title}</h2>
            {children}
        </section>
    );
}

export default function DesignSystem() {
    return (
        <div className="min-h-screen bg-white px-6 py-12 font-sans text-ink-900">
            <Head title="Design System" />

            <div className="mx-auto max-w-5xl space-y-14">
                <header className="space-y-2">
                    <h1 className="text-4xl font-extrabold text-brand-800">
                        Design System
                    </h1>
                    <p className="text-ink-600">
                        Phase 0 tokens, read live from app.css. W = contrast vs
                        white, K = vs ink-900. Pass threshold 4.5:1.
                    </p>
                </header>

                <Section title="Colour ramps">
                    <div className="space-y-6">
                        {RAMPS.map((ramp) => (
                            <div key={ramp.name} className="space-y-2">
                                <h3 className="text-sm font-bold text-ink-700 capitalize">
                                    {ramp.name}
                                </h3>
                                <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-11">
                                    {ramp.steps.map((step) => (
                                        <Swatch
                                            key={step}
                                            token={`--color-${ramp.name}-${step}`}
                                        />
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </Section>

                <Section title="Semantic chips">
                    <div className="flex flex-wrap gap-4">
                        {SEMANTICS.map((name) => (
                            <ChipContrast
                                key={name}
                                label={name}
                                surface={`--color-${name}-surface`}
                                ink={`--color-${name}-ink`}
                            />
                        ))}
                    </div>
                </Section>

                <Section title="Facet decodability">
                    <p className="text-sm text-ink-600">
                        These four must stay distinguishable — they are the only
                        cue separating filter types on Find Tutors.
                    </p>
                    <div className="flex flex-wrap gap-4">
                        {FACETS.map((name) => (
                            <ChipContrast
                                key={name}
                                label={name}
                                surface={`--color-facet-${name}-surface`}
                                ink={`--color-facet-${name}-ink`}
                            />
                        ))}
                    </div>
                </Section>

                <Section title="Type scale">
                    <div className="space-y-2">
                        {TYPE_STEPS.map((cls) => (
                            <div
                                key={cls}
                                className="flex items-baseline gap-4 border-b border-ink-100 pb-2"
                            >
                                <span className="w-20 shrink-0 font-mono text-xs text-ink-400">
                                    {cls}
                                </span>
                                <span
                                    className={`${cls} font-semibold text-ink-900`}
                                >
                                    Find the right tutor
                                </span>
                            </div>
                        ))}
                    </div>
                </Section>

                <Section title="Bangla / Latin specimen">
                    <p className="text-sm text-ink-600">
                        Mixed-script rendering relies on per-glyph unicode-range
                        fallback. Latin must be Instrument Sans, Bengali must be
                        Hind Siliguri, on the same line.
                    </p>
                    <div className="space-y-2">
                        {[400, 500, 600, 700].map((weight) => (
                            <p
                                key={weight}
                                className="text-2xl text-ink-900"
                                style={{ fontWeight: weight }}
                            >
                                SSC · এসএসসি · ৳ 8,000/month · টিউটর খুঁজুন
                            </p>
                        ))}
                    </div>
                </Section>

                <Section title="Primitives">
                    <div className="flex flex-wrap items-center gap-3">
                        <Button>Primary</Button>
                        <Button variant="secondary">Secondary</Button>
                        <Button variant="outline">Outline</Button>
                        <Button variant="destructive">Destructive</Button>
                        <Badge>Badge</Badge>
                        <Badge variant="secondary">Secondary</Badge>
                    </div>
                    <div className="max-w-xs">
                        <Input placeholder="Focus me to check the ring" />
                    </div>
                </Section>
            </div>
        </div>
    );
}
