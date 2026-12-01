import { useEffect, useState, type RefObject } from "react";

/**
 * Tracks whether the target element is currently intersecting the viewport.
 * Used to pause off-screen animations automatically.
 */
export function useInView(ref: RefObject<HTMLElement | null>, threshold = 0.15): boolean {
  const [isInView, setIsInView] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsInView(entry.isIntersecting);
        }
      },
      { threshold },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, threshold]);

  return isInView;
}
