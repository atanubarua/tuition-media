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

/**
 * Maps the shared `t.brand.*` / `t.footer.*` translation keys onto
 * PublicFooter's `labels` prop shape. Previously each of the 4 public pages
 * re-derived this mapping by hand and drifted: FindTutors.tsx read from a
 * separate t.find_tutors.footer_* namespace, and tuition-posts/show.tsx
 * hardcoded English copyright text and omitted terms/privacy/contact
 * entirely. One shared mapping means a translation key can't silently
 * diverge per page again.
 */
export function footerLabels(t: Record<string, any>) {
    return {
        name: str(t?.brand?.name),
        tuition: str(t?.brand?.tuition),
        media: str(t?.brand?.media),
        description: str(t?.footer?.description),
        copyright: str(t?.footer?.copyright),
        siteHeading: str(t?.footer?.site_heading),
        home: str(t?.footer?.home),
        findTutors: str(t?.footer?.find_tutors),
        tuitionJobs: str(t?.footer?.tuition_jobs),
        guardiansTutorsHeading: str(t?.footer?.guardians_tutors_heading),
        postTuition: str(t?.footer?.post_tuition),
        becomeTutor: str(t?.footer?.become_tutor),
        legalHeading: str(t?.footer?.legal_heading),
        terms: str(t?.footer?.terms),
        privacy: str(t?.footer?.privacy),
        contact: str(t?.footer?.contact),
    };
}
