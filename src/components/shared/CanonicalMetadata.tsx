import { useEffect } from 'react';
import { appUrl, developerUrl, publicUrl, type Surface } from '../../lib/domains';

export function CanonicalMetadata({ surface, path }: { surface: Surface; path: string }) {
  useEffect(() => {
    const canonical = surface === 'public' ? publicUrl(path) : surface === 'developer' ? developerUrl(path) : appUrl(path);
    let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'canonical';
      document.head.appendChild(link);
    }
    link.href = canonical;
    let robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement('meta');
      robots.name = 'robots';
      document.head.appendChild(robots);
    }
    robots.content = surface === 'app' ? 'noindex,nofollow' : 'index,follow';
  }, [surface, path]);
  return null;
}
