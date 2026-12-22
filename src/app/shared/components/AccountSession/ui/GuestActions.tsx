import { Menu } from 'lucide-react';
import { ACCOUNT_HEADER_ACTION_CLASS } from './actionStyles';

type GuestActionsProps = {
  onOpen: () => void;
};

export function GuestActions({ onOpen }: GuestActionsProps) {
  return (
    <button
      type="button"
      aria-label="Entrar con Google"
      className={`${ACCOUNT_HEADER_ACTION_CLASS} sm:col-start-1 sm:row-start-1`}
      onClick={onOpen}
    >
      <Menu aria-hidden="true" className="size-9" />
    </button>
  );
}
