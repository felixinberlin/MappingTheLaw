// SPDX-License-Identifier: Apache-2.0
// Pages for reading load when someone opens them, so the start page stays small.
import { pick } from "@mappingthelaw/explorer/language";
import type { ComponentType } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";

export function LazyPage<P extends object>({ load, title, props }: { load: () => Promise<ComponentType<P>>; title: string; props: P }) {
  const [Page, setPage] = useState<ComponentType<P>>();
  const [failed, setFailed] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const hadFocus = useRef(false);
  useEffect(() => {
    let active = true;
    load().then(
      (loaded) => {
        if (!active) return;
        hadFocus.current = document.activeElement === heading.current;
        setPage(() => loaded);
      },
      () => { if (active) setFailed(true); },
    );
    return () => { active = false; };
  }, []);
  // After a click in the menu the heading of the waiting page has the focus. Hand it on, unless the page already chose a place.
  useEffect(() => {
    if (Page && hadFocus.current && document.activeElement === document.body) document.querySelector<HTMLElement>("main h1")?.focus();
  }, [Page]);
  return Page ? <Page {...props} /> : (
    <>
      <h1 ref={heading} tabIndex={-1}>{title}</h1>
      <p role="status">{failed
        ? pick("Die Seite konnte nicht geladen werden. Bitte laden Sie sie neu.", "The page could not be loaded. Please reload it.")
        : pick("Die Seite wird geladen …", "Loading the page …")}</p>
    </>
  );
}
