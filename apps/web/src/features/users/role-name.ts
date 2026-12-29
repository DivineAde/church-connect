export const roleName = (role: string) =>
  role.charAt(0) + role.slice(1).toLowerCase().replaceAll('_', ' ');
