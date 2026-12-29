import { options, type Spec } from '@/features/admin/kit';

export const welfareSpecs: Spec[] = [
  {
    name: 'type',
    label: 'What kind of help?',
    type: 'select',
    required: true,
    options: options(
      'FOOD',
      'EDUCATION',
      'MEDICAL',
      'FINANCIAL',
      'EMERGENCY',
      'HOME_VISIT',
      'HOSPITAL_VISIT',
    ),
  },
  { name: 'contactName', label: 'Your name', required: true },
  { name: 'contactPhone', label: 'Phone', type: 'tel', required: true },
  { name: 'details', label: 'What do you need?', type: 'textarea', required: true },
];

export const profileSpecs: Spec[] = [
  { name: 'phone', label: 'Phone', type: 'tel', required: true },
  { name: 'skills', label: 'Skills', type: 'textarea', required: true },
  { name: 'interests', label: 'What would you like to help with?', type: 'textarea' },
  { name: 'availability', label: 'When are you free?', required: true },
];
