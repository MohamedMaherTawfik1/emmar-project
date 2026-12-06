/*
 * The shared variables of the app's logic (59 of them: the clock NOW, the brand, the open round RUN, filters and
 * flags of each page…). They were top-level variables of the old legacy script; tools/hoist-state.cjs moved them here
 * so its code could be split into modules. main.ts gives each one its first value, in the original order
 * (`G.NOW = new Date();`), and the modules read and write them as G.<name>. Each should end up typed in the module
 * that owns it.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const G: Record<string, any> = {};
