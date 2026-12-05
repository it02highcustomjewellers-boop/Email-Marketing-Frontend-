import { useEffect } from "react";

export function useAutoHideScrollbar(ref) {
  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    let timeoutId;
    const handleScroll = () => {
      element.classList.add("is-scrolling");
      window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(
        () => element.classList.remove("is-scrolling"),
        700,
      );
    };
    element.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      element.removeEventListener("scroll", handleScroll);
      window.clearTimeout(timeoutId);
    };
  }, [ref]);
}
