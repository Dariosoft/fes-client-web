import { LogIn } from 'lucide-react';
import { buildGoogleLoginUrl } from '../../../shared/api/account/build-google-login-url/build-google-login-url';
import { redirectToUrl } from '../../../shared/lib/auth-return-url/auth-return-url';

const GOOGLE_BUTTON_CLASS =
  'inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-border bg-card px-4 text-sm font-bold text-card-foreground transition-colors duration-200 ease-out hover:bg-card-foreground/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none';

export type GoogleLoginButtonProps = {
  previousUrl: string;
};

export function GoogleLoginButton({ previousUrl }: GoogleLoginButtonProps) {
  function handleClick() {
    redirectToUrl(buildGoogleLoginUrl(previousUrl));
  }

  return (
    <button type="button" className={GOOGLE_BUTTON_CLASS} onClick={handleClick}>
      <LogIn aria-hidden="true" className="size-5 shrink-0" />
      <span>Entrar con Google</span>
    </button>
  );
}
