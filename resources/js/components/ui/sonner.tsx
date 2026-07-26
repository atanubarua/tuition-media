import { useAppearance } from '@/hooks/use-appearance';
import { Toaster as Sonner, type ToasterProps } from 'sonner';

function Toaster({ ...props }: ToasterProps) {
    const { appearance } = useAppearance();

    return (
        <Sonner
            theme={appearance}
            className="toaster group"
            position="bottom-right"
            richColors
            style={
                {
                    '--normal-bg': 'var(--popover)',
                    '--normal-text': 'var(--popover-foreground)',
                    '--normal-border': 'var(--border)',
                    '--success-bg': 'var(--color-money-solid)',
                    '--success-text': '#ffffff',
                    '--success-border': 'var(--color-money-ink)',
                    '--error-bg': 'var(--color-danger)',
                    '--error-text': '#ffffff',
                    '--error-border': 'var(--color-danger-ink)',
                } as React.CSSProperties
            }
            {...props}
        />
    );
}

export { Toaster };
