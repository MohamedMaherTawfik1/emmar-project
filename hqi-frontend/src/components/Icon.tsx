import { hqi } from '../bridge/hqi';

/** The app's own icon set (legacy `IC`), drawn the same way as legacy `icon()`. */
export function Icon({ name, className = 'i' }: { name: string; className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      aria-hidden="true"
      // icon paths are fixed strings that ship with the app, never user data
      dangerouslySetInnerHTML={{ __html: hqi().IC[name] ?? '' }}
    />
  );
}
