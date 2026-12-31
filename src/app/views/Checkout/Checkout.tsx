import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getAddresses } from '../../shared/api/account/get-addresses/get-addresses';
import { postAddress } from '../../shared/api/account/post-address/post-address';
import type { Address } from '../../shared/api/account/types';
import { postPurchase } from '../../shared/api/orders/post-purchase/post-purchase';
import type { OrderAddressSnapshot } from '../../shared/api/orders/types';
import { useCart } from '../../shared/components/Cart/hooks/use-cart/use-cart';
import { AddressSection, type AddressLoadStatus } from './components/AddressSection';
import { CheckoutSummary } from './components/CheckoutSummary';
import { DeliveryNotesField } from './components/DeliveryNotesField';
import { CHECKOUT_COPY } from './constants';
import { buildOrderRequest } from './lib/build-order-request/build-order-request';
import {
  EMPTY_NEW_ADDRESS,
  toAddressSnapshot,
  validateCheckoutAddress,
  type NewAddressErrors,
  type NewAddressField,
  type NewAddressValues,
} from './lib/checkout-validation/checkout-validation';

const SUBMIT_BUTTON_CLASS =
  'inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl bg-primary px-4 font-display font-bold text-on-primary transition duration-200 ease-out hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none';

export function Checkout() {
  const params = useParams();
  const sellerAccountId = params.sellerAccountId ?? '';
  const navigate = useNavigate();
  const { carts, removeCart, closeCart } = useCart();
  const cart = carts.find((entry) => entry.sellerAccountId === sellerAccountId) ?? null;
  const hasCart = cart !== null && cart.items.length > 0;

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addressStatus, setAddressStatus] = useState<AddressLoadStatus>('loading');
  const [addressLoadAttempt, setAddressLoadAttempt] = useState(0);
  const [selectionMode, setSelectionMode] = useState<'saved' | 'new'>('saved');
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [newAddressValues, setNewAddressValues] = useState<NewAddressValues>(EMPTY_NEW_ADDRESS);
  const [newAddressErrors, setNewAddressErrors] = useState<NewAddressErrors>({});
  const [createdAddress, setCreatedAddress] = useState<OrderAddressSnapshot | null>(null);
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (!hasCart) {
      return;
    }

    let cancelled = false;

    async function loadAddresses() {
      setAddressStatus('loading');

      try {
        const loaded = await getAddresses();

        if (cancelled) {
          return;
        }

        setAddresses(loaded);
        setAddressStatus('ready');
      } catch {
        if (cancelled) {
          return;
        }

        setAddresses([]);
        setAddressStatus('error');
      }
    }

    void loadAddresses();

    return () => {
      cancelled = true;
    };
  }, [addressLoadAttempt, hasCart]);

  function handleRetryAddresses() {
    setAddressLoadAttempt((current) => current + 1);
  }

  function handleSelectSaved(addressId: string) {
    setSelectionMode('saved');
    setSelectedAddressId(addressId);
    setCreatedAddress(null);
    setFormError(null);
    setNewAddressErrors({});
  }

  function handleSelectNew() {
    setSelectionMode('new');
    setSelectedAddressId(null);
    setCreatedAddress(null);
    setFormError(null);
  }

  function handleNewAddressChange(field: NewAddressField, value: string) {
    setNewAddressValues((current) => ({ ...current, [field]: value }));
    setNewAddressErrors((current) => {
      if (current[field] === undefined) {
        return current;
      }

      const next = { ...current };

      delete next[field];

      return next;
    });
    setCreatedAddress(null);
  }

  async function createNewAddress(): Promise<OrderAddressSnapshot | null> {
    if (createdAddress !== null) {
      return createdAddress;
    }

    const selection = validateCheckoutAddress({ mode: 'new', values: newAddressValues });

    if (!selection.valid || selection.createAddress === null) {
      return null;
    }

    const created = await postAddress(selection.createAddress);
    const snapshot = toAddressSnapshot(created);

    setCreatedAddress(snapshot);

    return snapshot;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submittingRef.current || cart === null || cart.items.length === 0) {
      return;
    }

    const selection =
      selectionMode === 'saved'
        ? {
            mode: 'saved' as const,
            address: addresses.find((entry) => entry.id === selectedAddressId) ?? null,
          }
        : { mode: 'new' as const, values: newAddressValues };
    const validation = validateCheckoutAddress(selection);

    if (!validation.valid) {
      setFormError(validation.error);
      setNewAddressErrors(validation.fieldErrors);
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setFormError(null);
    setSubmitError(null);

    try {
      let deliveryAddress = validation.address;

      if (selectionMode === 'new') {
        try {
          const newAddress = await createNewAddress();

          if (newAddress === null) {
            setFormError(CHECKOUT_COPY.incompleteNewAddress);
            return;
          }

          deliveryAddress = newAddress;
        } catch {
          setSubmitError(CHECKOUT_COPY.addressError);
          return;
        }
      }

      const request = buildOrderRequest({
        tenantId: sellerAccountId,
        items: cart.items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
        deliveryAddress,
        deliveryNotes,
      });

      try {
        const orderId = await postPurchase(request);

        removeCart(sellerAccountId);
        closeCart();
        void navigate(`/pedidos/${encodeURIComponent(orderId)}`);
      } catch {
        setSubmitError(CHECKOUT_COPY.orderError);
      }
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <section
      aria-label={CHECKOUT_COPY.title}
      className="mx-auto flex w-full max-w-3xl min-w-0 flex-col gap-4 px-4 py-6 md:py-10"
    >
      <h1 className="font-display text-2xl font-bold break-words text-foreground">
        {CHECKOUT_COPY.title}
      </h1>
      <CheckoutSummary cart={cart} />
      {hasCart ? (
        <form
          noValidate
          onSubmit={(event) => {
            void handleSubmit(event);
          }}
          className="flex min-w-0 flex-col gap-4"
        >
          <AddressSection
            addresses={addresses}
            status={addressStatus}
            onRetry={handleRetryAddresses}
            selectionMode={selectionMode}
            selectedAddressId={selectedAddressId}
            onSelectSaved={handleSelectSaved}
            onSelectNew={handleSelectNew}
            newAddressValues={newAddressValues}
            newAddressErrors={newAddressErrors}
            onNewAddressChange={handleNewAddressChange}
            disabled={isSubmitting}
          />
          {formError !== null ? (
            <p role="alert" className="text-sm font-semibold text-destructive">
              {formError}
            </p>
          ) : null}
          <DeliveryNotesField
            value={deliveryNotes}
            onChange={setDeliveryNotes}
            disabled={isSubmitting}
          />
          {submitError !== null ? (
            <p role="alert" className="text-sm font-semibold text-destructive">
              {submitError}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={isSubmitting}
            aria-busy={isSubmitting}
            className={SUBMIT_BUTTON_CLASS}
          >
            {isSubmitting ? CHECKOUT_COPY.submitting : CHECKOUT_COPY.submit}
          </button>
        </form>
      ) : null}
    </section>
  );
}
