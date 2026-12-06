import { useLayoutEffect, useRef, type DetailsHTMLAttributes } from 'react';

/**
 * <details> whose open state is set from `open` on every render, as the legacy pages did by rebuilding their HTML
 * on each update (a section the user closed opens again if the page's rule says it should be open).
 * React's own `open` prop only applies when the value changes, so a closed section would stay closed.
 */
export function Details({ open, children, ...rest }: DetailsHTMLAttributes<HTMLDetailsElement> & { open: boolean; [k: `data-${string}`]: string }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useLayoutEffect(() => { if (ref.current && ref.current.open !== open) ref.current.open = open; });
  return <details ref={ref} {...rest}>{children}</details>;
}
