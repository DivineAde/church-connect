import { z } from 'zod';

const email = z.string().trim().pipe(z.email('Enter a valid email address'));
const newPassword = z.string().min(12, 'Use at least 12 characters').max(128);

export const schemas = {
  login: z.object({ email, password: z.string().min(1, 'Enter your password') }),
  register: z.object({
    name: z.string().trim().min(2, 'Enter your full name'),
    email,
    password: newPassword,
  }),
  email: z.object({ email }),
  reset: z.object({ password: newPassword }),
  change: z.object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    newPassword,
  }),
};

export const fields = {
  name: { name: 'name', label: 'Full name', type: 'text', autoComplete: 'name' },
  email: { name: 'email', label: 'Email address', type: 'email', autoComplete: 'email' },
  password: {
    name: 'password',
    label: 'Password',
    type: 'password',
    autoComplete: 'current-password',
  },
  newPassword: {
    name: 'password',
    label: 'Password',
    type: 'password',
    autoComplete: 'new-password',
    hint: 'At least 12 characters. A short sentence works well.',
  },
};
