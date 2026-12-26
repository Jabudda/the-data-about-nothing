/**
 * A minimal hash router. Hash URLs (#/gallery/vis-005) work on GitHub Pages
 * without any server configuration, and deep links survive a page reload.
 */
import { useEffect, useState, type AnchorHTMLAttributes, type ReactNode } from 'react';

const parse = () => window.location.hash.replace(/^#\/?/, '').split('?')[0].split('/').filter(Boolean);

export function useRoute(): string[] {
  const [segments, setSegments] = useState<string[]>(parse);
  useEffect(() => {
    const onChange = () => setSegments(parse());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return segments;
}

export const href = (to: string) => `#${to.startsWith('/') ? to : `/${to}`}`;

export function navigate(to: string) {
  window.location.hash = href(to).slice(1);
}

interface LinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  to: string;
  children: ReactNode;
}

export function Link({ to, children, ...rest }: LinkProps) {
  return (
    <a href={href(to)} {...rest}>
      {children}
    </a>
  );
}
