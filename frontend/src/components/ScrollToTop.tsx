import { useEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

/** Start new pages at the top; leave back/forward to the browser's own restoration. */
export function ScrollToTop() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    if (navigationType !== "POP") window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname, navigationType]);

  return null;
}
