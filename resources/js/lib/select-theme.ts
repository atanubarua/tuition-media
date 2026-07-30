import type { StylesConfig } from 'react-select';

type SelectSize = 'sm' | 'md';

type SelectStyleOptions = {
    size?: SelectSize;
    invalid?: boolean;
};

const SIZE: Record<SelectSize, { borderRadius: string; minHeight: string }> = {
    sm: { borderRadius: '0.5rem', minHeight: '38px' },
    md: { borderRadius: '0.75rem', minHeight: '42px' },
};

/**
 * Shared react-select styling, driven by the design tokens.
 *
 * react-select writes these values into inline style attributes, and var()
 * resolves fine there, so the control tracks --color-* at render time with no
 * JS colour plumbing and no hardcoded hex. This replaces three near-identical
 * style objects that were previously inlined in FindTutors, each carrying its
 * own copy of #cbd5e1 / #eff6ff / #1e293b / #3b82f6 / #2563eb / #94a3b8.
 *
 * The focus ring (brand-600 border + 1px box-shadow) is applied to every
 * control for consistency — it is the react-select equivalent of the --ring
 * treatment the shadcn inputs already get.
 */
export function selectStyles<Option = unknown>({
    size = 'sm',
    invalid = false,
}: SelectStyleOptions = {}): StylesConfig<Option, false> {
    const { borderRadius, minHeight } = SIZE[size];

    return {
        control: (base, state) => ({
            ...base,
            borderRadius,
            minHeight,
            fontSize: '14px',
            borderColor: invalid
                ? 'var(--color-danger)'
                : state.isFocused
                  ? 'var(--color-brand-600)'
                  : 'var(--color-ink-300)',
            boxShadow: state.isFocused
                ? '0 0 0 1px var(--color-brand-600)'
                : 'none',
            '&:hover': {
                borderColor: invalid
                    ? 'var(--color-danger)'
                    : 'var(--color-brand-600)',
            },
        }),
        menu: (base) => ({
            ...base,
            zIndex: 60,
            fontSize: '14px',
            borderRadius,
        }),
        option: (base, state) => ({
            ...base,
            backgroundColor: state.isSelected
                ? 'var(--color-brand-700)'
                : state.isFocused
                  ? 'var(--color-brand-50)'
                  : 'white',
            color: state.isSelected ? 'white' : 'var(--color-ink-800)',
        }),
        singleValue: (base) => ({ ...base, color: 'var(--color-ink-800)' }),
        input: (base) => ({ ...base, color: 'var(--color-ink-800)' }),
        placeholder: (base) => ({ ...base, color: 'var(--color-ink-400)' }),
    };
}
