import { Menu } from 'lucide-react';
import { ACCOUNT_HEADER_ACTION_CLASS } from './actionStyles';

type SignedInActionsProps = {
  onOpen: () => void;
};

export function SignedInActions({ onOpen }: SignedInActionsProps) {
  return (
    <button
      type="button"
      aria-label="Salir"
      className={`${ACCOUNT_HEADER_ACTION_CLASS} sm:col-start-1 sm:row-start-1`}
      onClick={onOpen}
    >
      <Menu aria-hidden="true" className="size-7" />
    </button>
  );
}
