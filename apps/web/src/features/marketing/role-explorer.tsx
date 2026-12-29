'use client';

import { type Permission, ROLE_PERMISSIONS, type Role } from '@churchconnect/shared';
import { useState } from 'react';

const ROLES: [Role, string][] = [
  ['PASTOR', 'Pastor'],
  ['CHURCH_ADMIN', 'Church administrator'],
  ['DEPARTMENT_LEADER', 'Department leader'],
  ['COUNSELLOR', 'Counsellor'],
  ['WELFARE_OFFICER', 'Welfare officer'],
  ['USHER', 'Usher'],
  ['MEMBER', 'Member'],
];

// Each row is open to a role that holds the permission. Read from the same table the server enforces.
const AREAS: [string, Permission][] = [
  ['Member records', 'members.read'],
  ['Taking attendance', 'attendance.create'],
  ['Events', 'events.manage'],
  ['Departments', 'departments.lead'],
  ['Visitor follow-up', 'visitors.follow_up'],
  ['Announcements', 'announcements.manage'],
  ['Prayer requests', 'prayer_requests.read'],
  ['Counselling', 'counselling.manage'],
  ['Welfare requests', 'welfare.manage'],
  ['User accounts', 'users.manage'],
];

export function RoleExplorer() {
  const [role, setRole] = useState<Role>('CHURCH_ADMIN');
  const allowed = ROLE_PERMISSIONS[role];

  return (
    <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
      <fieldset className="flex flex-wrap content-start gap-2 lg:flex-col">
        <legend className="sr-only">Choose a role</legend>
        {ROLES.map(([value, label]) => (
          <label
            key={value}
            className="flex min-h-11 cursor-pointer items-center rounded-lg px-4 font-medium has-checked:bg-lamp has-checked:text-ink has-focus-visible:outline-3 has-focus-visible:outline-lamp not-has-checked:bg-white/10"
          >
            <input
              type="radio"
              name="role"
              value={value}
              checked={role === value}
              onChange={() => setRole(value)}
              className="sr-only"
            />
            {label}
          </label>
        ))}
      </fieldset>
      <ul aria-live="polite" className="grid content-start gap-2 sm:grid-cols-2">
        {AREAS.map(([area, permission]) => {
          const open = allowed.includes(permission);
          return (
            <li
              key={area}
              className={`flex items-center justify-between gap-3 rounded-lg p-4 transition-colors ${open ? 'bg-white text-ink' : 'bg-white/5 text-white/70'}`}
            >
              <span className="font-semibold">{area}</span>
              <span className="text-sm">{open ? 'Can open' : 'No access'}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
