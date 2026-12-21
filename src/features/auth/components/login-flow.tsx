'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { GooglePhoneRequired, OtpSent, SessionResponse } from '../api/types';
import { useGoogleSignIn } from '../api/use-google-sign-in';
import { CheckEmailStep } from './check-email-step';
import { EmailLoginStep } from './email-login-step';
import { ForgotPasswordStep } from './forgot-password-step';
import { OtpStep } from './otp-step';
import { PhoneStep } from './phone-step';
import { RegisterStep } from './register-step';

type Step =
  | { name: 'phone' }
  | { name: 'otp'; phone: string; sent: OtpSent }
  | { name: 'email' }
  | { name: 'register' }
  | { name: 'forgot' }
  | { name: 'check-email'; email: string; kind: 'verify' | 'reset' };

const GOOGLE_ERROR = "Google sign-in didn't finish. Try again or use your mobile number.";

/**
 * The whole customer login (wireframe IAM-W5): mobile -> OTP, email login / register / forgot,
 * Google. Used full page on /login and inside the header sheet/dialog (LoginLauncher).
 */
export function LoginFlow({
  next,
  initialStep = 'phone',
  onDone,
  onStepChange
}: {
  /** Where to go after login (already checked with safeNextPath). */
  next: string;
  initialStep?: 'phone' | 'email';
  /** The dialog closes itself here. */
  onDone?: () => void;
  onStepChange?: (step: Step['name']) => void;
}) {
  const router = useRouter();
  const [step, setStepState] = useState<Step>(
    initialStep === 'email' ? { name: 'email' } : { name: 'phone' }
  );
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [google, setGoogle] = useState<GooglePhoneRequired | null>(null);
  const [googleError, setGoogleError] = useState<string | null>(null);
  const googleSignIn = useGoogleSignIn();

  function setStep(s: Step) {
    setStepState(s);
    onStepChange?.(s.name);
  }

  function signedIn(session: SessionResponse) {
    onDone?.();
    if (session.isNewCustomer) {
      router.push(`/complete-profile?next=${encodeURIComponent(next)}`);
    } else {
      router.push(next);
    }
    router.refresh();
  }

  function googleFailed() {
    setGoogleError(GOOGLE_ERROR);
    setStep({ name: 'phone' });
  }

  async function continueWithGoogle(idToken: string) {
    setGoogleError(null);
    try {
      const result = await googleSignIn.mutateAsync(idToken);
      if ('status' in result) {
        setGoogle(result);
        setStep({ name: 'phone' });
      } else {
        signedIn(result);
      }
    } catch {
      googleFailed();
    }
  }

  switch (step.name) {
    case 'phone':
      return (
        <PhoneStep
          initialPhone={phone}
          notice={google ? 'Add your mobile number to finish signing in with Google.' : undefined}
          googleError={googleError}
          googleLoading={googleSignIn.isPending}
          onGoogle={(idToken) => void continueWithGoogle(idToken)}
          onGoogleError={googleFailed}
          onUseEmail={() => setStep({ name: 'email' })}
          onSent={(p, sent) => {
            setPhone(p);
            setStep({ name: 'otp', phone: p, sent });
          }}
        />
      );
    case 'otp':
      return (
        <OtpStep
          phone={step.phone}
          sent={step.sent}
          googleLinkToken={google?.googleLinkToken}
          onBack={() => setStep({ name: 'phone' })}
          onSignedIn={signedIn}
        />
      );
    case 'email':
      return (
        <EmailLoginStep
          initialEmail={email}
          onBack={() => setStep({ name: 'phone' })}
          onRegister={() => setStep({ name: 'register' })}
          onForgot={(e) => {
            setEmail(e);
            setStep({ name: 'forgot' });
          }}
          onSignedIn={signedIn}
        />
      );
    case 'register':
      return (
        <RegisterStep
          onBack={() => setStep({ name: 'email' })}
          onRegistered={(e) => {
            setEmail(e);
            setStep({ name: 'check-email', email: e, kind: 'verify' });
          }}
        />
      );
    case 'forgot':
      return (
        <ForgotPasswordStep
          initialEmail={email}
          onBack={() => setStep({ name: 'email' })}
          onSent={(e) => {
            setEmail(e);
            setStep({ name: 'check-email', email: e, kind: 'reset' });
          }}
        />
      );
    case 'check-email':
      return (
        <CheckEmailStep
          email={step.email}
          kind={step.kind}
          onStartAgain={() => setStep({ name: step.kind === 'verify' ? 'register' : 'forgot' })}
        />
      );
  }
}
