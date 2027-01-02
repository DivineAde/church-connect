'use client';

import { ApiError } from '@churchconnect/api-client';
import { Button } from '@churchconnect/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type ReactNode, useEffect, useState, useSyncExternalStore } from 'react';
import { api } from '@/lib/api';
import { AuthForm } from './auth-form';
import { ResendVerification } from './resend-verification';
import { SpamHint } from './spam-hint';
import { fields, schemas } from './schemas';
import { useMe } from './use-me';

const link =
  'inline-flex min-h-11 items-center text-sm font-medium text-brand underline-offset-4 hover:underline';

async function post(path: string, body: unknown) {
  return (await api.request(path, { method: 'POST', body, skipRefresh: true })).message;
}

/** The emailed token sits after "#", so it never reaches a server log. */
function useHashToken() {
  return useSyncExternalStore(
    (notify) => {
      window.addEventListener('hashchange', notify);
      return () => window.removeEventListener('hashchange', notify);
    },
    () => new URLSearchParams(window.location.hash.slice(1)).get('token') ?? '',
    () => null,
  );
}

/** Someone already signed in has no use for these forms, so they go to their dashboard. */
function useSkipWhenSignedIn() {
  const router = useRouter();
  const signedIn = Boolean(useMe().data);
  useEffect(() => {
    if (!signedIn) return;
    // Return to a check-in that was interrupted by signing in.
    const next = sessionStorage.getItem('next');
    sessionStorage.removeItem('next');
    router.replace(next?.startsWith('/check-in#') ? next : '/dashboard');
  }, [signedIn, router]);
}

function Screen({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <div className="grid gap-6">
      <div className="grid gap-2">
        <h1 className="text-4xl font-medium">{title}</h1>
        <p className="text-muted">{intro}</p>
      </div>
      {children}
    </div>
  );
}

export function LoginScreen() {
  const client = useQueryClient();
  const [unverified, setUnverified] = useState('');
  useSkipWhenSignedIn();
  return (
    <Screen title="Sign in" intro="Welcome back. Use the email you registered with.">
      <AuthForm
        schema={schemas.login}
        fields={[fields.email, fields.password]}
        action="Sign in"
        pending="Signing in"
        submit={async (v) => {
          setUnverified('');
          try {
            return await post('/auth/login', v);
          } catch (error) {
            // Only said once the password is right, so it gives nothing away to a stranger.
            if (error instanceof ApiError && /verify your email/i.test(error.message)) {
              setUnverified(v.email!);
            }
            throw error;
          }
        }}
        // Asking who is signed in again moves the person on, through the hook above.
        onDone={() => void client.resetQueries()}
      />
      {unverified && <ResendVerification key={unverified} email={unverified} wait={false} />}
      <p className="flex flex-wrap justify-between gap-x-4 border-t border-line pt-4">
        <Link href="/forgot-password" className={link}>
          Forgot your password?
        </Link>
        <Link href="/register" className={link}>
          Create an account
        </Link>
      </p>
    </Screen>
  );
}

export function RegisterScreen() {
  useSkipWhenSignedIn();
  const [sent, setSent] = useState('');
  const [email, setEmail] = useState('');
  return (
    <Screen
      title={sent ? 'Check your email' : 'Create an account'}
      intro={sent ? 'One more step.' : 'It takes a minute. We will email you a link to confirm.'}
    >
      {sent ? (
        <>
          <p role="status" className="leading-relaxed">
            {sent} We sent it to <strong className="break-all">{email}</strong>.
          </p>
          <SpamHint />
          <ResendVerification email={email} />
          <Button variant="ghost" type="button" onClick={() => setSent('')}>
            Wrong email? Start again
          </Button>
        </>
      ) : (
        <AuthForm
          schema={schemas.register}
          fields={[fields.name, fields.email, fields.newPassword]}
          action="Create account"
          pending="Creating account"
          submit={(v) => {
            setEmail(v.email!);
            return post('/auth/register', v);
          }}
          onDone={setSent}
        />
      )}
      <p className="text-muted">
        By registering you accept the{' '}
        <Link href="/privacy" className="text-brand underline">
          privacy notice
        </Link>
        .
      </p>
      <Link href="/login" className={link}>
        Back to sign in
      </Link>
    </Screen>
  );
}

export function ForgotScreen() {
  const [sent, setSent] = useState(false);
  return (
    <Screen title="Forgot your password?" intro="Enter your email and we will send a reset link.">
      <AuthForm
        schema={schemas.email}
        fields={[fields.email]}
        action="Send reset link"
        pending="Sending"
        submit={async (v) => {
          setSent(false);
          const message = await post('/auth/forgot-password', v);
          setSent(true);
          return message;
        }}
      />
      {sent && <SpamHint />}
      <Link href="/login" className={link}>
        Back to sign in
      </Link>
    </Screen>
  );
}

export function ResetScreen() {
  const token = useHashToken();
  const [done, setDone] = useState('');
  return (
    <Screen title="Choose a new password" intro="At least 12 characters.">
      {done ? (
        <p role="status">{done}</p>
      ) : token === '' ? (
        <p>This page needs the link from your reset email.</p>
      ) : (
        <AuthForm
          schema={schemas.reset}
          fields={[fields.newPassword]}
          action="Change password"
          pending="Changing password"
          submit={(v) => post('/auth/reset-password', { ...v, token })}
          onDone={setDone}
        />
      )}
      <Link href={done ? '/login' : '/forgot-password'} className={link}>
        {done ? 'Sign in' : 'Request a new link'}
      </Link>
    </Screen>
  );
}

export function VerifyScreen() {
  const token = useHashToken();
  const [resent, setResent] = useState(false);
  // A button, not an automatic call: mail scanners that open links must not use up the token.
  const verify = useMutation({ mutationFn: () => post('/auth/verify-email', { token }) });
  return (
    <Screen title="Verify your email" intro="This confirms the address belongs to you.">
      {verify.isSuccess ? (
        <p role="status">{verify.data}</p>
      ) : token === '' ? (
        <p>This page needs the link from your verification email.</p>
      ) : (
        <Button disabled={!token || verify.isPending} onClick={() => verify.mutate()}>
          {verify.isPending ? 'Verifying' : 'Verify my email'}
        </Button>
      )}
      {verify.isError && (
        <p role="alert" className="text-danger">
          {verify.error.message}
        </p>
      )}
      {(verify.isError || token === '') && (
        <AuthForm
          schema={schemas.email}
          fields={[fields.email]}
          action="Send a new link"
          pending="Sending"
          submit={async (v) => {
            const message = await post('/auth/resend-verification', v);
            setResent(true);
            return message;
          }}
        />
      )}
      {resent && <SpamHint />}
      <Link href="/login" className={link}>
        Go to sign in
      </Link>
    </Screen>
  );
}
