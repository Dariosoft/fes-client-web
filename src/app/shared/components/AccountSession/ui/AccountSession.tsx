import { LayoutDashboard, LogIn, LogOut, ShoppingBag, Store } from 'lucide-react';
import { useCallback, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getPanelBaseUrl } from '../../../config/panel-base-url';
import {
  AUTH_SHOP_CHROME_STATE_KEY,
  type ShopChrome,
} from '../../../config/shop-chrome';
import {
  buildAuthPath,
  capturePreviousUrl,
} from '../../../lib/auth-return-url/auth-return-url';
import { LeftOverlaySidebar } from '../../LeftOverlaySidebar/LeftOverlaySidebar';
import { useAccountSession } from '../hooks/use-account-session/use-account-session';
import { SESSION_STATUS } from '../constants';
import { ACCOUNT_SIDEBAR_ACTION_CLASS, ACCOUNT_SIDEBAR_NAV_CLASS } from './actionStyles';
import { GuestActions } from './GuestActions';
import { SessionNotice } from './SessionNotice';
import { SignedInActions } from './SignedInActions';

export type AccountSessionProps = {
  shopChrome?: ShopChrome | null;
};

export function AccountSession({ shopChrome = null }: AccountSessionProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { status, account, notice, logout } = useAccountSession();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const openSidebar = useCallback(() => {
    setIsSidebarOpen(true);
  }, []);
  const closeSidebar = useCallback(() => {
    setIsSidebarOpen(false);
  }, []);
  const isAuthenticated = status === SESSION_STATUS.authenticated && account !== null;
  const isGuest = status === SESSION_STATUS.anonymous || status === SESSION_STATUS.unreachable;

  function handleLoginClick() {
    const previousUrl = capturePreviousUrl(location);
    const state =
      shopChrome !== null && shopChrome.shop !== null
        ? { previousUrl, [AUTH_SHOP_CHROME_STATE_KEY]: shopChrome }
        : { previousUrl };

    setIsSidebarOpen(false);
    void navigate(buildAuthPath(previousUrl), { state });
  }

  async function handleLogoutClick() {
    if (isLoggingOut) {
      return;
    }

    setIsLoggingOut(true);

    try {
      const didLogout = await logout().then(
        () => true,
        () => false,
      );

      if (didLogout) {
        setIsSidebarOpen(false);
      }
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <>
      <div className="col-start-1 row-start-1 flex min-w-0 items-center justify-self-start gap-2 sm:contents">
        {isAuthenticated ? <SignedInActions onOpen={openSidebar} /> : null}
        {isGuest ? <GuestActions onOpen={openSidebar} /> : null}
      </div>

      <LeftOverlaySidebar isOpen={isSidebarOpen} onClose={closeSidebar} label="Cuenta">
        <div className="flex flex-1 flex-col justify-between gap-6">
          <nav aria-label="Navegación principal" className="flex flex-col gap-1">
            <p className="px-3 pb-1 font-display text-xs font-semibold tracking-wide text-popup-muted-foreground uppercase">
              Tiendas
            </p>
            <a href="/" className={ACCOUNT_SIDEBAR_NAV_CLASS} onClick={closeSidebar}>
              <Store aria-hidden="true" className="size-5" />
              <span>Explorar tiendas</span>
            </a>
            <a
              href={getPanelBaseUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className={ACCOUNT_SIDEBAR_NAV_CLASS}
              onClick={closeSidebar}
            >
              <LayoutDashboard aria-hidden="true" className="size-5" />
              <span>Abrir mi tienda</span>
            </a>
            {isAuthenticated ? (
              <>
                <p className="px-3 pt-3 pb-1 font-display text-xs font-semibold tracking-wide text-popup-muted-foreground uppercase">
                  Compras
                </p>
                <Link
                  to="/compras"
                  className={ACCOUNT_SIDEBAR_NAV_CLASS}
                  onClick={closeSidebar}
                >
                  <ShoppingBag aria-hidden="true" className="size-5" />
                  <span>Compras realizadas</span>
                </Link>
              </>
            ) : null}
          </nav>

          <div className="flex flex-col gap-4">
            <hr className="border-t border-separator/60" />
            {isAuthenticated ? (
              <>
                <div className="flex flex-col gap-1">
                  <h2 className="min-w-0 break-words font-display text-base font-bold text-popup-foreground">
                    {account.name}
                  </h2>
                  <p className="min-w-0 text-xs font-medium break-all text-popup-muted-foreground">
                    {account.email}
                  </p>
                </div>
                <div className="pl-2">
                  <button
                    type="button"
                    aria-label="Cerrar sesión"
                    className={ACCOUNT_SIDEBAR_ACTION_CLASS}
                    onClick={() => {
                      void handleLogoutClick();
                    }}
                    disabled={isLoggingOut}
                    aria-busy={isLoggingOut}
                  >
                    <LogOut aria-hidden="true" className="size-5" />
                    <span>{isLoggingOut ? 'Cerrando sesión…' : 'Cerrar sesión'}</span>
                  </button>
                </div>
              </>
            ) : null}
            {isGuest ? (
              <>
                <h2 className="font-display text-base font-bold text-popup-foreground">Iniciar sesión</h2>
                <button
                  type="button"
                  aria-label="Entrar"
                  className={ACCOUNT_SIDEBAR_ACTION_CLASS}
                  onClick={handleLoginClick}
                >
                  <LogIn aria-hidden="true" className="size-5" />
                  <span>Entrar</span>
                </button>
              </>
            ) : null}
            {notice ? <SessionNotice notice={notice} /> : null}
          </div>
        </div>
      </LeftOverlaySidebar>
    </>
  );
}
