import { AlertCircle } from 'lucide-react';
import type { SessionNotice as SessionNoticeKind } from '../hooks/use-account-session/use-account-session';

const NOTICE_COPY: Record<SessionNoticeKind, string> = {
  'session-unreachable': 'No se pudo comprobar la sesión.',
  'login-failed': 'No se pudo entrar.',
};

type SessionNoticeProps = {
  notice: SessionNoticeKind;
};

export function SessionNotice({ notice }: SessionNoticeProps) {
  return (
    <p
      className="flex items-start gap-2 rounded-xl border border-destructive bg-popup px-3 py-2 text-sm text-popup-foreground"
      role="alert"
      aria-live="polite"
    >
      <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span>{NOTICE_COPY[notice]}</span>
    </p>
  );
}
