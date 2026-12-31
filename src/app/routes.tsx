import { createBrowserRouter, type RouteObject } from 'react-router-dom';
import { RequireAuth } from './shared/components/RequireAuth/RequireAuth';
import { Auth } from './views/Auth/Auth';
import { Checkout } from './views/Checkout/Checkout';
import { Layout } from './views/Layout/Layout';
import { OrderDetail } from './views/OrderDetail/OrderDetail';
import { PublicationDetail } from './views/PublicationDetail/PublicationDetail';
import { Purchases } from './views/Purchases/Purchases';
import { ResetPassword } from './views/ResetPassword/ResetPassword';
import { SellerShop } from './views/SellerShop/SellerShop';
import { ShopPublicationDetail } from './views/ShopPublicationDetail/ShopPublicationDetail';
import { ShopScope } from './views/ShopScope/ShopScope';
import { Storefront } from './views/Storefront/Storefront';
import { VerifyEmail } from './views/VerifyEmail/VerifyEmail';

export const appRoutes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      {
        index: true,
        element: <Storefront />,
      },
      {
        path: 'publication/:productRef',
        element: <PublicationDetail />,
      },
      {
        path: 'auth',
        element: <Auth />,
      },
      {
        path: 'auth/verify-email',
        element: <VerifyEmail />,
      },
      {
        path: 'auth/reset-password',
        element: <ResetPassword />,
      },
      {
        path: 'shop/:shopSlug',
        element: <ShopScope />,
        children: [
          {
            index: true,
            element: <SellerShop />,
          },
          {
            path: 'publication/:productRef',
            element: <ShopPublicationDetail />,
          },
        ],
      },
      {
        path: 'checkout/:sellerAccountId',
        element: (
          <RequireAuth>
            <Checkout />
          </RequireAuth>
        ),
      },
      {
        path: 'compras',
        element: (
          <RequireAuth>
            <Purchases />
          </RequireAuth>
        ),
      },
      {
        path: 'pedidos/:orderId',
        element: (
          <RequireAuth>
            <OrderDetail />
          </RequireAuth>
        ),
      },
    ],
  },
];

export const router = createBrowserRouter(appRoutes);
