import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { DEFAULT_TITLE, getCanonicalUrl, getIndexablePage } from './seoConfig';

function setMeta(attr, key, content) {
  let node = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!content) {
    node?.remove();
    return;
  }
  if (!node) {
    node = document.createElement('meta');
    node.setAttribute(attr, key);
    document.head.appendChild(node);
  }
  node.setAttribute('content', content);
}

function setCanonical(href) {
  let node = document.head.querySelector('link[rel="canonical"]');
  if (!href) {
    node?.remove();
    return;
  }
  if (!node) {
    node = document.createElement('link');
    node.rel = 'canonical';
    document.head.appendChild(node);
  }
  node.href = href;
}

/** Keeps the document head in step with client-side navigation. */
export default function RouteSeo() {
  const { pathname } = useLocation();

  useEffect(() => {
    const page = getIndexablePage(pathname);
    const title = page?.title || DEFAULT_TITLE;
    const url = page ? getCanonicalUrl(page) : null;

    document.title = title;
    setMeta('name', 'robots', page ? 'index, follow, max-image-preview:large' : 'noindex, follow');
    setCanonical(url);
    setMeta('property', 'og:url', url);
    setMeta('property', 'og:title', title);
    setMeta('name', 'twitter:title', title);
    if (page) {
      setMeta('name', 'description', page.description);
      setMeta('property', 'og:description', page.description);
      setMeta('name', 'twitter:description', page.description);
    }
  }, [pathname]);

  return null;
}
