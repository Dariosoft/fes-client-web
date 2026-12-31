import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { buildAuthRedirectPath } from '../../lib/auth-return-url/auth-return-url';
import { SESSION_STATUS } from '../AccountSession/constants';
import { useAccountSession } from '../AccountSession/hooks/use-account-session/use-account-session';

type RequireAuthProps = {
  children: ReactNode;
};

export function RequireAuth({ children }: RequireAuthProps) {
  const location = useLocation();
  const { status, refresh } = useAccountSession();

  if (status === SESSION_STATUS.loading) {
    return (
      <p role="status" className="px-4 py-10 text-center text-sm font-semibold text-foreground">
        Comprobando sesión…
      </p>
    );
  }

  if (status === SESSION_STATUS.authenticated) {
    return <>{children}</>;
  }

  if (status === SESSION_STATUS.unreachable) {
    return (
      <section
        role="alert"
        className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-10 text-center"
      >
        <p className="text-sm font-semibold text-foreground">
          No se pudo comprobar la sesión. Intentá nuevamente.
        </p>
        <button
          type="button"
          onClick={refresh}
          className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl bg-primary px-4 text-sm font-bold text-on-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Reintentar
        </button>
      </section>
    );
  }

  const returnTo = `${location.pathname}${location.search}`;

  return <Navigate to={buildAuthRedirectPath(returnTo)} replace />;
}
