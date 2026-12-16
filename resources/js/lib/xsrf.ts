/** Laravel's XSRF cookie, for fetch() requests that bypass Inertia. */
export function getXsrfToken(): string {
    const match = document.cookie.match(/XSRF-TOKEN=([^;]+)/);

    return match ? decodeURIComponent(match[1]) : '';
}
