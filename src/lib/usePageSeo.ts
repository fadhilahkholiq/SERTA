import { useEffect } from 'react';

interface PageSeoOptions {
  title: string;
  description: string;
  path: string;
  noindex?: boolean;
}

function upsertMeta(selector: string, attrs: Record<string, string>, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, v);
    }
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

/**
 * Updates per-route document title, meta description, canonical URL,
 * Open Graph / Twitter tags, and robots indexability.
 */
export function usePageSeo({
  title,
  description,
  path,
  noindex = false,
}: PageSeoOptions): void {
  useEffect(() => {
    if (typeof document === 'undefined') return;

    const origin =
      typeof window !== 'undefined' &&
      window.location.origin &&
      !window.location.origin.startsWith('http://localhost')
        ? window.location.origin
        : 'https://serta.pages.dev';
    const canonicalUrl = `${origin}${path}`;

    document.title = title;

    upsertMeta('meta[name="description"]', { name: 'description' }, description);
    upsertMeta(
      'meta[name="robots"]',
      { name: 'robots' },
      noindex ? 'noindex, nofollow' : 'index, follow'
    );

    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);

    upsertMeta('meta[property="og:title"]', { property: 'og:title' }, title);
    upsertMeta(
      'meta[property="og:description"]',
      { property: 'og:description' },
      description
    );
    upsertMeta('meta[property="og:url"]', { property: 'og:url' }, canonicalUrl);

    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title' }, title);
    upsertMeta(
      'meta[name="twitter:description"]',
      { name: 'twitter:description' },
      description
    );
  }, [title, description, path, noindex]);
}
