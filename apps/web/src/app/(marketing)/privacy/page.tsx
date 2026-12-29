import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Privacy notice' };

const PARTS = [
  [
    'What is collected',
    'Your name, email address, a hash of your password, your roles, and for each sign-in the browser used and the time.',
  ],
  [
    'Church records',
    'Member details kept by church administrators, attendance, department membership and event registrations. Visitors who fill the welcome form give a name, contact details and consent to be contacted.',
  ],
  [
    'Prayer and counselling',
    'What you write is confidential. Prayer requests are read by pastoral leaders, the person they assign and, only if you choose, the prayer team. Counselling reasons are read by the assigning pastor and your counsellor. The system records who opens these records. An anonymous request never shows your name in the application, although a signed-in request remains linked to your account in the database so that you can follow it. Database administrators can technically access stored data.',
  ],
  [
    'Welfare and volunteering',
    'A welfare request holds your name, phone number and what you need. It is read by the welfare approver and the officer assigned to you, and the system records who opens it. Volunteer registrations hold your phone, skills, availability and service hours, and are read by volunteer coordinators; leaders see the names and phone numbers of people on their shifts.',
  ],
  [
    'Why',
    'To run your account, keep it secure and send account emails such as verification and password reset.',
  ],
  [
    'Cookies',
    'Only the cookies needed to sign you in and to protect forms from forgery. There are no advertising or analytics cookies.',
  ],
  [
    'Your rights',
    'Under the Nigeria Data Protection Act 2023 you may ask to see, correct or delete your data. Ask your church administrator.',
  ],
];

export default function PrivacyPage() {
  return (
    <article className="mx-auto grid max-w-2xl gap-6 px-5 py-16">
      <h1 className="text-4xl font-bold">Privacy notice</h1>
      <p className="rounded-lg bg-surface p-4">
        Draft. The church must review it, and name its data protection contact, before real members
        register.
      </p>
      {PARTS.map(([heading, text]) => (
        <section key={heading}>
          <h2 className="text-xl font-bold">{heading}</h2>
          <p className="mt-2 leading-relaxed text-muted">{text}</p>
        </section>
      ))}
    </article>
  );
}
