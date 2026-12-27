import { createBrowserRouter, type RouteObject } from 'react-router-dom';
import { Auth } from './views/Auth/Auth';
import { Layout } from './views/Layout/Layout';
import { PublicationDetail } from './views/PublicationDetail/PublicationDetail';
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
    ],
  },
];

export const router = createBrowserRouter(appRoutes);
