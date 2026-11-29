// SPDX-License-Identifier: Apache-2.0
// cytoscape-fcose ships no types: it is a cytoscape extension registered with cytoscape.use (network layout).
declare module 'cytoscape-fcose' {
  import type { Ext } from 'cytoscape';
  const fcose: Ext;
  export default fcose;
}
