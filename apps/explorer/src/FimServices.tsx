// What FIM says about a norm, next to the graph. These are statements by FIM,
// not relations: they change neither the graph nor any expert status. Without
// an example nothing is shown, also no "no service".
import { FIM_GOLD } from "@mappingthelaw/fim";
import { fimExamples, fimExamplesForNorm } from "@mappingthelaw/fim-examples";
import { formatDate } from "@mappingthelaw/package-text";
import { useEffect, useRef } from "preact/hooks";

export interface FimServicesProps {
  normKey: string;
  pageUrl?: string | undefined;
  /** The address asked for these services: bring them into view, once, and move the focus there. */
  arrive?: boolean | undefined;
}

/** One arrival per page load, so choosing the norm again later does not move the page. */
let arrived = false;

export function FimServices({ normKey, pageUrl, arrive }: FimServicesProps) {
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!arrive || arrived || !box.current) return;
    arrived = true;
    // Only as far as needed, so the map beside or above stays in view.
    box.current.focus({ preventScroll: true });
    box.current.scrollIntoView({ block: "nearest" });
  }, [arrive]);
  const services = fimExamplesForNorm(normKey);
  if (services.length === 0) return null;
  return (
    <section class="fim-services" aria-labelledby="fim-services" tabIndex={-1} ref={box}>
      <h3 id="fim-services">Verwaltungsleistung laut FIM <span class="muted">(Beispiel)</span></h3>
      <p>FIM nennt diesen Paragraphen als Rechtsgrundlage für:</p>
      <ul>
        {services.map((service) => (
          <li key={service.key}>
            <a href={service.url} target="_blank" rel="noopener noreferrer">{service.name} (FIM-Portal, neuer Tab)</a>
            {service.releaseStatus === FIM_GOLD && <span class="muted"> · Status in FIM: gold</span>}
            {service.norms.some((norm) => norm.normKey === normKey && norm.inRange) && <span class="muted"> · im genannten Bereich</span>}
          </li>
        ))}
      </ul>
      <p class="muted">
        Angabe von FIM, abgerufen am {formatDate(fimExamples.retrievedAt)}. Keine Verbindung im Graphen, keine
        Fachprüfung und kein Hinweis auf einen Anspruch.
      </p>
      {pageUrl && <p><a class="see-in-app" href={pageUrl}>Wie FIM und Graph zusammenpassen</a></p>}
    </section>
  );
}
