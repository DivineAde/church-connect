const NAMES: Record<string, string> = {
  'settings.updated': 'Church settings changed',
  'users.invited': 'Account invited',
  'users.roles_changed': 'Roles changed',
  'users.activated': 'Account activated',
  'users.deactivated': 'Account deactivated',
  'users.sessions_revoked': 'Signed out on every device',
};

/** "auth.login_failed" reads as "Auth: login failed". */
export function actionName(action: string) {
  if (NAMES[action]) return NAMES[action];
  const [area = '', ...rest] = action.split('.');
  return `${area.charAt(0).toUpperCase()}${area.slice(1)}: ${rest.join(' ').replaceAll('_', ' ')}`;
}
