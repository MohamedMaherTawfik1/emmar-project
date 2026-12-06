/*
 * Loose DOM types for the code moved out of the old legacy script (only the src/core project sees this file): it looks
 * elements up by selector and uses them as the element it knows they are (an input's value, a select's options…).
 * As a module gets real types it stops relying on these.
 */
interface ParentNode {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  querySelector(selectors: string): any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  querySelectorAll(selectors: string): NodeListOf<any>;
}
interface Document {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  getElementById(elementId: string): any;
}
/** the Firebase compat SDK, set on window by src/main.tsx */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
declare const firebase: any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
declare const XLSX: any;
/** the legacy code keeps a few things on window (the dialogs and shell handles, libraries loaded on demand, settings) */
interface Window {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}
