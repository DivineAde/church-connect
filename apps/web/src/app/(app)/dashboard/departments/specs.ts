import type { Spec } from '@/features/admin/kit';

export const departmentSpecs: Spec[] = [
  { name: 'name', label: 'Name', required: true },
  { name: 'description', label: 'Description', type: 'textarea' },
];
