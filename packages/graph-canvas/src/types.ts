// SPDX-License-Identifier: Apache-2.0
// The canvas's view choices, shared by the canvas parts and the screen state without importing the canvas itself.
export type GraphCommand = { action: 'fit' | 'in' | 'out' | 'layout'; sequence: number };
export type GraphArrangement = 'groups' | 'network';
