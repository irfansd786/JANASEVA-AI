import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Ensures every route change starts cleanly at the top of the viewport and
 * resets any independently scrollable portal main column.
 */
export function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    document.querySelectorAll<HTMLElement>('[data-scroll-container="main"]').forEach((el) => {
      el.scrollTop = 0;
    });
  }, [pathname]);

  return null;
}
