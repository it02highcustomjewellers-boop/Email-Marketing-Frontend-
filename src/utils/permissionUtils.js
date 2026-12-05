export const hasRight = (user, right) =>
  Boolean(user?.permissions?.includes(right)) ||
  Boolean(user?.accessRights?.[right]) ||
  Boolean(user?.appRights?.[right]);

export const canManageUser = (user) =>
  hasRight(user, "users") || hasRight(user, "manageEmployeeAppRights");
