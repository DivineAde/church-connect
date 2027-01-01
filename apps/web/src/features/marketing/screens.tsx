import { cn } from '@churchconnect/ui';
import { Check } from 'lucide-react';
import { Shot } from './shot';

const SCREENS = [
  {
    name: 'Every member, one record',
    shot: 'members',
    facts: ['Import and export as CSV', 'A warning before a likely duplicate'],
  },
  {
    name: 'Programmes people can register for',
    shot: 'events',
    facts: ['Set the number of places', 'Open check-in on the day'],
  },
  {
    name: 'Counselling that stays private',
    shot: 'counselling',
    facts: ['Bookings cannot clash', 'Details never go in an email'],
  },
  {
    name: 'Volunteers where they are needed',
    shot: 'volunteer',
    facts: ['Places for each shift', 'Service hours recorded'],
  },
];

/** The modules, shown as the screens a team will actually use. */
export function Screens() {
  return (
    <section className="py-1">
      <div className="wide grid gap-16 bg-bg py-16 sm:gap-24 sm:py-24">
        {SCREENS.map(({ name, shot, facts }, i) => (
          <div key={name} className="grid items-center gap-8 lg:grid-cols-[2fr_3fr]">
            <div className={cn('grid gap-5', i % 2 === 1 && 'lg:order-2')}>
              <h2 className="text-3xl font-medium sm:text-4xl">{name}</h2>
              <ul className="grid gap-3">
                {facts.map((fact) => (
                  <li key={fact} className="flex gap-3">
                    <Check className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />
                    {fact}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-card bg-surface p-3 sm:p-6">
              <Shot name={shot} alt={`${name}: the screen in ChurchConnect`} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
