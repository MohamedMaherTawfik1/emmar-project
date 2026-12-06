import { installRouter } from './Pages';
import { toggleNavGroup } from './Rail';
import { paint, setAuthMode, setScreen, setVer } from './store';

export { Shell } from './Shell';

/** what the app's logic (src/core) calls in place of writing the shell's HTML itself */
export function installShell() {
  installRouter();
  window.__hqiShell = { paint, screen: setScreen, authMode: setAuthMode, navGrp: toggleNavGroup, ver: setVer };
}
