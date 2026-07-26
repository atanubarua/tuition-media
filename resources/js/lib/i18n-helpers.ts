/**
 * Shared across the public pages, which each receive a `translations` prop
 * shaped as `Record<string, any>` (the full trans() array for the active
 * locale) rather than a typed dictionary.
 */
export function str(value: unknown, fallback = ''): string {
    return typeof value === 'string' ? value : fallback;
}

export function replaceVars(
    template: string,
    vars: Record<string, string | number>,
): string {
    return Object.entries(vars).reduce(
        (result, [key, value]) => result.replace(`:${key}`, String(value)),
        template,
    );
}
