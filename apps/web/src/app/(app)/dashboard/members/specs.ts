import { options, type Spec } from '@/features/admin/kit';

export const memberSpecs: Spec[] = [
  { name: 'firstName', label: 'First name', required: true },
  { name: 'lastName', label: 'Last name', required: true },
  { name: 'phone', label: 'Phone', type: 'tel' },
  { name: 'email', label: 'Email', type: 'email' },
  { name: 'gender', label: 'Gender', type: 'select', options: options('FEMALE', 'MALE') },
  { name: 'dateOfBirth', label: 'Date of birth', type: 'date' },
  { name: 'address', label: 'Address', type: 'textarea' },
  {
    name: 'status',
    label: 'Status',
    type: 'select',
    options: options('PENDING', 'ACTIVE', 'INACTIVE', 'TRANSFERRED', 'ARCHIVED'),
  },
  { name: 'joinedAt', label: 'Date joined', type: 'date' },
  { name: 'allowDuplicate', label: 'Save even if a similar record exists', type: 'checkbox' },
];
