'use client';

import { ImageField } from '@/features/files/files';
import { api } from '@/lib/api';
import { Loaded, options, Panel, RecordForm, useGet } from './kit';
import { toast } from 'sonner';

interface Profile {
  id: string;
  number: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  address: string | null;
  gender: string | null;
  dateOfBirth: string | null;
}

export function MyProfile() {
  const query = useGet<Profile | null>('/members/me');
  return (
    <Panel title="My church profile">
      <div className="grid grid-cols-1 gap-4">
        <Loaded query={query}>
          {(m) =>
            m ? (
              <>
                <p className="text-muted">
                  {m.firstName} {m.lastName}, member {m.number}. Ask an administrator to correct
                  your name.
                </p>
                <ImageField purpose="MEMBER_PHOTO" ownerId={m.id} alt="Your photo" canEdit />
                <RecordForm
                  action="Save profile"
                  values={{ ...m }}
                  specs={[
                    { name: 'phone', label: 'Phone', type: 'tel' },
                    { name: 'address', label: 'Address' },
                    {
                      name: 'gender',
                      label: 'Gender',
                      type: 'select',
                      options: options('FEMALE', 'MALE'),
                    },
                    { name: 'dateOfBirth', label: 'Date of birth', type: 'date' },
                  ]}
                  submit={async (body) =>
                    toast.success(
                      (await api.request('/members/me', { method: 'POST', body })).message,
                    )
                  }
                />
              </>
            ) : (
              <p className="text-muted">
                Your account is not linked to a member record yet. An administrator can add you
                under Members with this email address.
              </p>
            )
          }
        </Loaded>
      </div>
    </Panel>
  );
}
