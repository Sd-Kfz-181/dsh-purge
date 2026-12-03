// UI derived from YuJunZhiXue/dsh-purge 1.1.71 (MIT). See LICENSE.
import { useState, useEffect } from "../shared/react.js";

export let dockBus = {
  open: false,
  tab: "clean",
  listeners: new Set(),
};

export function setDock(patch) {
  dockBus = Object.assign({}, dockBus, patch);
  if (patch.open && nativeSidebar) {
    try {
      nativeSidebar.openTab("dsh-purge");
    } catch {}
  }
  dockBus.listeners.forEach((fn) => {
    try {
      fn(dockBus);
    } catch {
      /* ignore */
    }
  });
}

export function useDock() {
  const [st, setSt] = useState(dockBus);
  useEffect(() => {
    const fn = (next) => setSt(next);
    dockBus.listeners.add(fn);
    return () => {
      dockBus.listeners.delete(fn);
    };
  }, []);
  return st;
}

export let nativeSidebar = null;

export function setNativeSidebar(sidebar) {
  nativeSidebar = sidebar;
}

export function clearNativeSidebar(sidebar) {
  if (nativeSidebar === sidebar) nativeSidebar = null;
}
