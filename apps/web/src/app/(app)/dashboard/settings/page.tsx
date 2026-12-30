'use client';

import { Alert, Button, buttonClass } from '@churchconnect/ui';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  Confirm,
  Facts,
  FormButton,
  Loaded,
  Page,
  Panel,
  RecordForm,
  Row,
  Rows,
  type Spec,
  useAction,
  useGet,
} from '@/features/admin/kit';
import { useMe } from '@/features/auth/use-me';
import { ImageField } from '@/features/files/files';
import { api } from '@/lib/api';

interface Item {
  id: string;
  kind: string;
  title: string;
  subtitle: string | null;
  body: string | null;
  url: string | null;
  position: number;
}

interface Settings {
  church: {
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
    address: string | null;
    welcome: string | null;
    about: string | null;
    accent: string | null;
    timezone: string;
  };
  content: Item[];
  system: { email: string; storage: string; welfareRetentionMonths: number | null };
}

const profile: Spec[] = [
  { name: 'name', label: 'Church name', required: true },
  { name: 'welcome', label: 'Welcome message (top of the website)', type: 'textarea' },
  { name: 'about', label: 'About the church', type: 'textarea' },
  { name: 'address', label: 'Address' },
  { name: 'phone', label: 'Public phone number', type: 'tel' },
  { name: 'email', label: 'Public email', type: 'email' },
  { name: 'accent', label: 'Website colour, for example #0d57a8 (leave empty for blue)' },
];

const SECTIONS = [
  ['SERVICE', 'Service times', 'Service name', 'Day and time, for example Sundays at 8:00'],
  ['LEADER', 'Leadership', 'Name', 'Role'],
  ['SERMON', 'Sermons', 'Sermon title', 'Preacher and date'],
  ['OUTREACH', 'Outreach', 'Programme', 'When and where'],
] as const;

const anchor = (name: string) => name.toLowerCase().replaceAll(' ', '-');

export default function SettingsPage() {
  const { data: me } = useMe();
  const allowed = Boolean(me?.permissions.includes('settings.manage'));
  const query = useGet<Settings>('/settings', allowed);
  const action = useAction();

  if (me && !allowed) return <Alert>You do not have permission to change church settings.</Alert>;

  return (
    <Page
      title="Church settings"
      description="Your church’s details and what appears on its website."
      actions={
        <Link href="/church" className={buttonClass('secondary')}>
          View the website
        </Link>
      }
    >
      <Loaded query={query}>
        {(s) => (
          <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[14rem_minmax(0,1fr)]">
            <nav
              aria-label="Settings sections"
              className="rounded-card border border-line bg-bg p-2 xl:sticky xl:top-20"
            >
              <ul className="flex flex-wrap xl:grid">
                {['Logo', 'Church details', ...SECTIONS.map((x) => x[1]), 'System'].map((name) => (
                  <li key={name}>
                    <a
                      href={`#${anchor(name)}`}
                      className="flex min-h-11 items-center px-3 text-sm font-medium hover:bg-surface rounded-tile"
                    >
                      {name}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="grid min-w-0 grid-cols-1 gap-4">
              <div id={anchor('Logo')}>
                <Panel title="Logo" description="Shown on your parish website.">
                  <ImageField
                    purpose="CHURCH_LOGO"
                    ownerId={s.church.id}
                    alt="Church logo"
                    canEdit
                    className="size-24"
                  />
                </Panel>
              </div>
              <div id={anchor('Church details')}>
                <Panel title="Church details">
                  <div className="max-w-2xl">
                    <RecordForm
                      action="Save settings"
                      specs={profile}
                      values={{ ...s.church }}
                      submit={async (body) => {
                        toast.success(
                          (await api.request('/settings', { method: 'POST', body })).message,
                        );
                      }}
                    />
                  </div>
                </Panel>
              </div>
              {SECTIONS.map(([kind, heading, title, subtitle]) => {
                const items = s.content.filter((c) => c.kind === kind);
                const specs: Spec[] = [
                  { name: 'title', label: title, required: true },
                  { name: 'subtitle', label: subtitle },
                  { name: 'body', label: 'Description', type: 'textarea' },
                  ...(kind === 'SERMON' || kind === 'OUTREACH'
                    ? [{ name: 'url', label: 'Link (https://…)' }]
                    : []),
                  { name: 'position', label: 'Order (lower shows first)', type: 'number' },
                ];
                return (
                  <div key={kind} id={anchor(heading)}>
                    <Panel
                      title={heading}
                      action={
                        <FormButton
                          label="Add"
                          title={`Add to ${heading.toLowerCase()}`}
                          variant="secondary"
                          specs={specs}
                          request={(body) => ({
                            method: 'POST',
                            path: '/settings/content',
                            body: { ...body, kind },
                          })}
                        />
                      }
                    >
                      {items.length === 0 ? (
                        <p className="text-muted">Nothing yet, so the website leaves this out.</p>
                      ) : (
                        <Rows>
                          {items.map((c) => (
                            <Row key={c.id}>
                              <div className="min-w-0 flex-1">
                                <p className="font-bold">{c.title}</p>
                                <p className="text-sm text-muted">{c.subtitle}</p>
                              </div>
                              <FormButton
                                label="Edit"
                                variant="secondary"
                                specs={specs}
                                values={{ ...c }}
                                request={(body) => ({
                                  method: 'PATCH',
                                  path: `/settings/content/${c.id}`,
                                  body: { ...body, kind },
                                })}
                              />
                              <Confirm
                                label="Remove"
                                question="It disappears from the website."
                                onConfirm={() =>
                                  action.mutate({
                                    method: 'DELETE',
                                    path: `/settings/content/${c.id}`,
                                  })
                                }
                              />
                            </Row>
                          ))}
                        </Rows>
                      )}
                    </Panel>
                  </div>
                );
              })}
              <div id={anchor('System')}>
                <Panel
                  title="System"
                  description="These are set on the server, not here, so that keys never reach a browser."
                >
                  <div className="grid justify-items-start gap-4">
                    <div className="w-full">
                      <Facts
                        items={[
                          ['Time zone', s.church.timezone],
                          ['Email', s.system.email],
                          ['File storage', s.system.storage],
                          [
                            'Welfare details kept',
                            s.system.welfareRetentionMonths
                              ? `${s.system.welfareRetentionMonths} months after closing`
                              : 'Indefinitely (no limit set)',
                          ],
                        ]}
                      />
                    </div>
                    <Button variant="secondary" onClick={() => void query.refetch()}>
                      Check again
                    </Button>
                  </div>
                </Panel>
              </div>
            </div>
          </div>
        )}
      </Loaded>
    </Page>
  );
}
