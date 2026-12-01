import { useEffect, type RefObject } from "react";

function getVisibleViewportHeight(el: Element): number {
  const rect = el.getBoundingClientRect();
  return Math.max(0, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0));
}

function isMostVisibleSection(targetEl: HTMLElement | null): boolean {
  if (!targetEl) {
    return false;
  }

  const targetVisible = getVisibleViewportHeight(targetEl);
  if (targetVisible <= 0) {
    return false;
  }

  const sections = document.querySelectorAll("[data-space-demo]");
  let bestVisible = 0;
  let bestEl: Element | null = null;

  for (const section of sections) {
    const visible = getVisibleViewportHeight(section);
    if (visible > bestVisible) {
      bestVisible = visible;
      bestEl = section;
    }
  }

  return bestEl === targetEl;
}

/**
 * Toggles an animated demo section with Spacebar only when that section
 * has the largest visible area in the viewport and focus is not in a control.
 */
export function useSpacebarToggle(sectionRef: RefObject<HTMLElement | null>, onToggle: () => void) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.code !== "Space" || event.repeat) {
        return;
      }

      const target = event.target;
      if (target instanceof HTMLElement) {
        const tag = target.tagName;
        if (
          tag === "INPUT" ||
          tag === "TEXTAREA" ||
          tag === "SELECT" ||
          tag === "BUTTON" ||
          tag === "A" ||
          target.isContentEditable ||
          target.getAttribute("role") === "tab"
        ) {
          return;
        }
      }

      if (!isMostVisibleSection(sectionRef.current)) {
        return;
      }

      event.preventDefault();
      onToggle();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [sectionRef, onToggle]);
}
