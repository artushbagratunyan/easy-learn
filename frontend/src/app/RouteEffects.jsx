import { useEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
export default function RouteEffects() {
  const { pathname, hash } = useLocation();
  const navigationType = useNavigationType();
  useEffect(() => {
    const main = document.querySelector("#main-content");
    const updateTitle = () => {
      const heading = main?.querySelector("h1")?.textContent?.trim();
      document.title = heading ? `${heading} · Easy Learn` : "Easy Learn";
    };
    updateTitle();
    const observer = new MutationObserver(updateTitle);
    if (main) observer.observe(main, { childList: true, characterData: true, subtree: true });
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else {
      if (navigationType !== "POP") window.scrollTo({ top: 0, behavior: "instant" });
      main?.focus({ preventScroll: true });
    }
    return () => observer.disconnect();
  }, [pathname, hash, navigationType]);
  return null;
}
