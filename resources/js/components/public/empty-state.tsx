import { Link } from '@inertiajs/react';
import type { LucideIcon } from 'lucide-react';

type EmptyStateAction =
    | { label: string; onClick: () => void }
    | { label: string; href: string };

type EmptyStateProps = {
    icon: LucideIcon;
    title: string;
    description?: string;
    action?: EmptyStateAction;
};

export function EmptyState({
    icon: Icon,
    title,
    description,
    action,
}: EmptyStateProps) {
    return (
        <div className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-ink-200 bg-ink-50 py-24 text-center">
            <div className="mb-5 rounded-full bg-white p-5 shadow-sm">
                <Icon className="h-8 w-8 text-ink-400" />
            </div>
            <h3 className="text-xl font-bold text-ink-900">{title}</h3>
            {description && (
                <p className="mt-2 max-w-sm text-ink-600">{description}</p>
            )}
            {action &&
                ('href' in action ? (
                    <Link
                        href={action.href}
                        className="mt-6 font-semibold text-brand-700 hover:text-brand-800"
                    >
                        {action.label}
                    </Link>
                ) : (
                    <button
                        type="button"
                        onClick={action.onClick}
                        className="mt-6 font-semibold text-brand-700 hover:text-brand-800"
                    >
                        {action.label}
                    </button>
                ))}
        </div>
    );
}
