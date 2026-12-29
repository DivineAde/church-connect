'use client';

import { Alert, Button, Card } from '@churchconnect/ui';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  Confirm,
  FormButton,
  Loaded,
  Page,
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

export default function SettingsPage() {
  const { data: me } = useMe();
  const allowed = Boolean(me?.permissions.includes('settings.manage'));
  const query = useGet<Settings>('/settings', allowed);
  const action = useAction();

  if (me && !allowed) return <Alert>You do not have permission to change church settings.</Alert>;

  return (
    <Page
      title="Church settings"
      actions={
        <Link href="/church" className="inline-flex min-h-11 items-center text-brand underline">
          View the website
        </Link>
      }
    >
      <Loaded query={query}>
        {(s) => (
          <>
            <Card className="grid gap-4">
              <h2 className="text-xl font-bold">Logo</h2>
              <ImageField
                purpose="CHURCH_LOGO"
                ownerId={s.church.id}
                alt="Church logo"
                canEdit
                className="size-24"
              />
            </Card>
            <Card className="grid gap-4">
              <h2 className="text-xl font-bold">Church details</h2>
              <RecordForm
                action="Save settings"
                specs={profile}
                values={{ ...s.church }}
                submit={async (body) => {
                  toast.success((await api.request('/settings', { method: 'POST', body })).message);
                }}
              />
            </Card>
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
                <section key={kind} className="grid gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-xl font-bold">{heading}</h2>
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
                  </div>
                  {items.length === 0 ? (
                    <p className="text-muted">Nothing yet, so the website leaves this out.</p>
                  ) : (
                    <Rows>
                      {items.map((c) => (
                        <Row key={c.id}>
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold">{c.title}</p>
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
                </section>
              );
            })}
            <Card className="grid gap-2">
              <h2 className="text-xl font-bold">System</h2>
              <p>Time zone: {s.church.timezone}</p>
              <p>Email: {s.system.email}</p>
              <p>File storage: {s.system.storage}</p>
              <p>
                Welfare details kept:{' '}
                {s.system.welfareRetentionMonths
                  ? `${s.system.welfareRetentionMonths} months after closing`
                  : 'indefinitely (no limit set)'}
              </p>
              <p className="text-sm text-muted">
                These are set on the server, not here, so that keys never reach a browser.
              </p>
              <Button
                variant="secondary"
                className="justify-self-start"
                onClick={() => void query.refetch()}
              >
                Check again
              </Button>
            </Card>
          </>
        )}
      </Loaded>
    </Page>
  );
}
