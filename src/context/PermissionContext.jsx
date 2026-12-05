import { createContext, useContext, useMemo } from "react";
import { AuthContext } from "./AuthContext";
export const PermissionContext = createContext(null);
export function PermissionProvider({ children }) {
  const { user } = useContext(AuthContext);
  const value = useMemo(() => {
    const accessRights = user?.accessRights || {};
    const hasPermission = (permission) => {
      if (!permission) return true;
      return accessRights[permission] === true;
    };
    return { user, hasPermission, can: hasPermission, isAdmin: false };
  }, [user]);
  return (
    <PermissionContext.Provider value={value}>
      {children}
    </PermissionContext.Provider>
  );
}
