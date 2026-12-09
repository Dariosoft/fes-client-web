import { createBrowserRouter } from 'react-router-dom';
import { Layout } from './views/Layout/Layout';
import { PublicationDetail } from './views/PublicationDetail/PublicationDetail';
import { SellerShop } from './views/SellerShop/SellerShop';
import { Storefront } from './views/Storefront/Storefront';

export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      {
        index: true,
        element: <Storefront />,
      },
      {
        path: 'publication/:id',
        element: <PublicationDetail />,
      },
      {
        path: 'shop/:sellerAccountId',
        element: <SellerShop />,
      },
    ],
  },
]);
