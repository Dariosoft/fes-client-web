import { createBrowserRouter } from 'react-router-dom';
import { Layout } from './views/Layout/Layout';
import { PublicationDetail } from './views/PublicationDetail/PublicationDetail';
import { SellerShop } from './views/SellerShop/SellerShop';
import { ShopPublicationDetail } from './views/ShopPublicationDetail/ShopPublicationDetail';
import { ShopScope } from './views/ShopScope/ShopScope';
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
        path: 'publication/:productRef',
        element: <PublicationDetail />,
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
]);
