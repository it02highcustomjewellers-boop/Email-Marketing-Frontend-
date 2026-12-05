import { createContext, useEffect, useState } from "react";
export const SidebarContext = createContext(null);
export function SidebarProvider({ children }) {
  const [isOpen, setIsOpen] = useState(
    () => typeof window === "undefined" || window.innerWidth > 1100,
  );
  useEffect(() => {
    const syncSidebar = () => setIsOpen(window.innerWidth > 1100);
    window.addEventListener("resize", syncSidebar);
    return () => window.removeEventListener("resize", syncSidebar);
  }, []);
  return (
    <SidebarContext.Provider value={{ isOpen, setIsOpen }}>
      {children}
    </SidebarContext.Provider>
  );
}
