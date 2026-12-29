import type { Spec } from '@/features/admin/kit';

export const visitorSpecs: Spec[] = [
  { name: 'firstName', label: 'First name', required: true },
  { name: 'lastName', label: 'Last name', required: true },
  { name: 'phone', label: 'Phone', type: 'tel' },
  { name: 'email', label: 'Email', type: 'email' },
  { name: 'service', label: 'Service attended' },
  { name: 'consent', label: 'They agreed to be contacted', type: 'checkbox' },
];
