import { options, type Spec, words, day } from '@/features/admin/kit';

export const prayerSpecs: Spec[] = [
  { name: 'title', label: 'Title', required: true },
  {
    name: 'category',
    label: 'Category',
    type: 'select',
    required: true,
    options: options(
      'FAMILY',
      'HEALTH',
      'FINANCIAL',
      'CAREER',
      'EDUCATION',
      'SPIRITUAL_GROWTH',
      'RELATIONSHIPS',
      'THANKSGIVING',
      'OTHER',
    ),
  },
  { name: 'description', label: 'Your request', type: 'textarea', required: true },
  { name: 'shareWithTeam', label: 'The whole prayer team may read this', type: 'checkbox' },
  { name: 'anonymous', label: 'Do not show my name to anyone', type: 'checkbox' },
];

export const timeSpecs: Spec[] = [
  { name: 'preferredAt', label: 'When would suit you?', type: 'datetime-local', required: true },
  { name: 'alternativeAt', label: 'Another time that works (optional)', type: 'datetime-local' },
];

export const counsellingSpecs: Spec[] = [
  {
    name: 'category',
    label: 'What is it about?',
    type: 'select',
    required: true,
    options: options(
      'MARRIAGE',
      'RELATIONSHIPS',
      'FAMILY',
      'PERSONAL',
      'SPIRITUAL_GUIDANCE',
      'CAREER_GUIDANCE',
      'YOUTH',
      'OTHER',
    ),
  },
  {
    name: 'mode',
    label: 'How would you like to meet?',
    type: 'select',
    required: true,
    options: options('IN_PERSON', 'ONLINE'),
  },
  { name: 'reason', label: 'A short reason', type: 'textarea', required: true },
  ...timeSpecs,
];

export function History({
  items,
}: {
  items: { id: string; action: string; at: string; by: string | null }[];
}) {
  return (
    <>
      <h2 className="text-xl font-bold">History</h2>
      <ul className="grid gap-1 text-muted">
        {items.map((h) => (
          <li key={h.id}>
            {words(h.action.toUpperCase())}
            {h.by && ` by ${h.by}`}, {day(h.at)}
          </li>
        ))}
      </ul>
    </>
  );
}
