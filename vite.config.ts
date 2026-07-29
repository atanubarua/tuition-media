import inertia from '@inertiajs/vite';
import { wayfinder } from '@laravel/vite-plugin-wayfinder';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import { bunny } from 'laravel-vite-plugin/fonts';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [
        laravel({
            input: ['resources/css/app.css', 'resources/js/app.tsx'],
            refresh: true,
            fonts: [
                bunny('Instrument Sans', {
                    weights: [400, 500, 600, 700],
                }),
                // Covers the Bengali block (U+0980-09FF), which Instrument
                // Sans does not. See the --font-sans comment in app.css for
                // why the two are stacked rather than switched on [lang].
                //
                // preload: false is load-bearing. The bengali subsets are
                // ~70 KB per weight; preloading all four put 376 KB of
                // render-blocking, high-priority font fetches in front of
                // every visitor, including the English half who never render
                // a Bengali glyph. Total preload went 469 KB -> 94 KB by
                // turning this off. font-display: swap already covers the
                // tradeoff: text paints in the fallback and swaps on arrival.
                //
                // `subsets` is passed but bunny() currently ignores it — the
                // latin and latin-ext faces are still declared. That is
                // harmless: Instrument Sans is first in the stack and wins
                // every Latin glyph, so those faces are never matched and
                // never downloaded. They cost a few KB of CSS, nothing more.
                bunny('Hind Siliguri', {
                    weights: [400, 500, 600, 700],
                    subsets: ['bengali'],
                    preload: false,
                }),
            ],
        }),
        inertia(),
        react({
            babel: {
                plugins: ['babel-plugin-react-compiler'],
            },
        }),
        tailwindcss(),
        wayfinder({
            formVariants: true,
        }),
    ],
});
