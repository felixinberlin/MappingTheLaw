// SPDX-License-Identifier: Apache-2.0
// Shows a workspace on the whole screen. The browser's Fullscreen API is used where it
// exists; where it is missing or refused (iPhone Safari allows it only for video) the workspace instead covers the
// window with a CSS class, so the button always does something. Escape leaves both forms.
import { useEffect, useRef, useState } from 'preact/hooks';

export function useFullscreen<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    // The browser can leave full screen on its own (Escape, a system gesture); follow it.
    const follow = () => { if (!document.fullscreenElement) setActive(false); };
    document.addEventListener('fullscreenchange', follow);
    return () => document.removeEventListener('fullscreenchange', follow);
  }, []);

  useEffect(() => {
    if (!active) return;
    // The CSS fallback has no browser exit, so Escape closes it here; the page behind must not scroll meanwhile.
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape' && !document.fullscreenElement) setActive(false); };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = overflow; };
  }, [active]);

  const toggle = () => {
    if (active) {
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
      setActive(false);
      return;
    }
    setActive(true);
    const element = ref.current;
    if (element && typeof element.requestFullscreen === 'function') void element.requestFullscreen().catch(() => undefined);
  };

  return { ref, active, toggle };
}
