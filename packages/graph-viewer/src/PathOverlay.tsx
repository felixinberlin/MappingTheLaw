// SPDX-License-Identifier: Apache-2.0
import type { CanvasHook } from '@mappingthelaw/graph-canvas';
import { useEffect, useState } from 'preact/hooks';

export interface GraphPath {
  anchor: string;
  label: string;
  steps: { label: string; href: string }[];
}

/** Render in viewport coordinates so the secondary path never participates in layout. */
export function PathOverlay({ canvas, path }: { canvas: Parameters<CanvasHook>[0]; path: GraphPath }) {
  const [point, setPoint] = useState<{ x: number; y: number; width: number }>();
  useEffect(() => {
    const update = () => {
      const node = canvas.getElementById(path.anchor);
      if (!node.length) { setPoint(undefined); return; }
      const { x, y } = node.renderedPosition();
      const width = canvas.width();
      setPoint(old => old && old.x === x && old.y === y && old.width === width ? old : { x, y, width });
    };
    update();
    canvas.on('render', update);
    return () => { canvas.off('render', update); };
  }, [canvas, path.anchor]);
  if (!point || !path.steps.length) return null;
  const left = point.x > point.width / 2;
  const width = Math.min(196, point.width * .46);
  const x = left ? 8 : point.width - width - 8;
  const row = 33;
  const bottom = 23 + path.steps.length * row;
  return <svg class="mtl-path-overlay" aria-label={path.label}>
    <title>{path.label}</title>
    <path d={`M ${x + width / 2} 20 V ${bottom - 18} L ${point.x} ${point.y}`} />
    <circle cx={point.x} cy={point.y} r="5" />
    {path.steps.map((step, i) => <a key={i} href={step.href} target="_blank" rel="noopener noreferrer" aria-label={step.label}>
      <title>{step.label}</title>
      <rect x={x} y={12 + i * row} width={width} height="25" rx="4" />
      <foreignObject x={x + 5} y={12 + i * row} width={width - 10} height="25"><span>{step.label}</span></foreignObject>
    </a>)}
  </svg>;
}
