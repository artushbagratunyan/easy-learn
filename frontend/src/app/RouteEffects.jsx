import { useEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
export default function RouteEffects() {
  const { pathname, hash } = useLocation();
  const navigationType = useNavigationType();
  useEffect(() => {
    if (hash) { document.getElementById(hash.slice(1))?.scrollIntoView(); return; }
    if (navigationType !== "POP") window.scrollTo({ top: 0, behavior: "instant" });
    document.querySelector("#main-content")?.focus({ preventScroll: true });
  }, [pathname, hash, navigationType]);
  return null;
}
