import { useEffect } from 'react';

/**
 * Minimal per-route title/meta for the SPA. Search engines that do not run
 * JavaScript still see the global tags from index.html; this keeps the tab,
 * history and JS-rendering crawlers consistent per public route.
 */
export function usePageMeta(title: string, description: string) {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = title;

    const upsert = (selector: string, create: () => HTMLMetaElement, value: string) => {
      let el = document.head.querySelector<HTMLMetaElement>(selector);
      if (!el) {
        el = create();
        document.head.appendChild(el);
      }
      const previous = el.getAttribute('content');
      el.setAttribute('content', value);
      return () => {
        if (previous === null) el.remove();
        else el.setAttribute('content', previous);
      };
    };

    const cleanups = [
      upsert('meta[name="description"]', () => {
        const m = document.createElement('meta');
        m.setAttribute('name', 'description');
        return m;
      }, description),
      upsert('meta[property="og:title"]', () => {
        const m = document.createElement('meta');
        m.setAttribute('property', 'og:title');
        return m;
      }, title),
      upsert('meta[property="og:description"]', () => {
        const m = document.createElement('meta');
        m.setAttribute('property', 'og:description');
        return m;
      }, description),
    ];

    return () => {
      document.title = previousTitle;
      cleanups.forEach((fn) => fn());
    };
  }, [title, description]);
}
