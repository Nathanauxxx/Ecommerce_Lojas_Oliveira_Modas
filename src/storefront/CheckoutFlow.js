import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  API_BASE,
  INITIAL_CHECKOUT_CUSTOMER,
  PAYMENT_PROVIDER_LABELS,
  formatBRL,
  readApiError,
} from './shared';

export const CheckoutPage = ({
  cart,
  onIncrement,
  onDecrement,
  onRemove,
  onOrderPlaced,
  auth,
  authFetch,
  onRequireLogin,
}) => {
  const navigate = useNavigate();
  const [customer, setCustomer] = useState(INITIAL_CHECKOUT_CUSTOMER);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('');
  const [paymentLoading, setPaymentLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [orderResult, setOrderResult] = useState(null);
  const [redirectingToPayment, setRedirectingToPayment] = useState(false);

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + (item.price ?? 0) * (item.qty ?? 0), 0),
    [cart]
  );
  const shipping = subtotal >= 600 || subtotal === 0 ? 0 : 28;
  const discount = 0;
  const total = Math.max(0, subtotal + shipping - discount);

  useEffect(() => {
    const controller = new AbortController();

    async function loadPaymentMethods() {
      try {
        setPaymentLoading(true);
        const res = await fetch(`${API_BASE}/payment-methods`, { signal: controller.signal });
        if (!res.ok) throw new Error('payment_methods_failed');
        const data = await res.json();
        setPaymentMethods(Array.isArray(data) ? data : []);
        setSelectedPaymentMethod((current) => current || data?.[0]?.code || '');
      } catch (err) {
        if (err.name !== 'AbortError') {
          setPaymentMethods([]);
          setSelectedPaymentMethod('');
        }
      } finally {
        setPaymentLoading(false);
      }
    }

    loadPaymentMethods();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!auth?.access) return;
    const controller = new AbortController();

    async function loadProfile() {
      try {
        const res = await authFetch(`${API_BASE}/account/me`, { signal: controller.signal });
        if (!res.ok) return;
        const data = await res.json().catch(() => ({}));
        setCustomer((current) => ({
          ...current,
          customer_name:
            current.customer_name ||
            [data.first_name, data.last_name].filter(Boolean).join(' ') ||
            data.username ||
            '',
          customer_email: current.customer_email || data.email || '',
        }));
      } catch (err) {
        if (err.name !== 'AbortError') {
          // Ignore account prefill failures in checkout.
        }
      }
    }

    loadProfile();
    return () => controller.abort();
  }, [auth, authFetch]);

  const handleCustomerChange = (field, value) => {
    setCustomer((current) => ({ ...current, [field]: value }));
  };

  const handleSubmitOrder = async () => {
    if (cart.length === 0 || submitting) return;

    const requiredFields = [
      ['customer_name', 'Informe o nome do cliente.'],
      ['customer_email', 'Informe o email para receber confirmacoes.'],
      ['customer_phone', 'Informe um telefone para contato.'],
      ['shipping_postal_code', 'Informe o CEP da entrega.'],
      ['shipping_state', 'Informe o estado da entrega.'],
      ['shipping_city', 'Informe a cidade da entrega.'],
      ['shipping_address_line1', 'Informe o endereco da entrega.'],
    ];

    for (const [field, message] of requiredFields) {
      if (!customer[field]?.trim()) {
        setError(message);
        return;
      }
    }

    try {
      setSubmitting(true);
      setError('');
      const payload = {
        items: cart.map((item) => ({ id: item.id, size: item.size, qty: item.qty })),
        payment_method: selectedPaymentMethod,
        ...customer,
      };

      const res = await authFetch(`${API_BASE}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.status === 401) {
        onRequireLogin?.();
        throw new Error('auth_required');
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(readApiError(data, 'checkout_failed'));

      setOrderResult(data);
      onOrderPlaced?.(data);
    } catch (err) {
      if (err.message === 'auth_required') {
        setError('Faca login para concluir o pedido e salvar no seu historico.');
      } else {
        setError(
          err.message !== 'checkout_failed'
            ? err.message
            : 'Nao foi possivel concluir o pedido agora. Tente novamente.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (!orderResult?.payment_checkout_url) return undefined;
    const timeoutId = window.setTimeout(() => {
      setRedirectingToPayment(true);
      window.location.assign(orderResult.payment_checkout_url);
    }, 1200);
    return () => window.clearTimeout(timeoutId);
  }, [orderResult]);

  if (orderResult) {
    const requiresExternalPayment = Boolean(orderResult.payment_checkout_url);
    return (
      <section className="mx-auto max-w-2xl rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-sm">
        <p className="text-xs uppercase tracking-[0.2em] text-emerald-600">
          {requiresExternalPayment ? 'Pedido criado' : 'Pedido confirmado'}
        </p>
        <h1 className="mt-2 text-3xl font-display font-semibold text-kola">
          {requiresExternalPayment ? 'Agora finalize o pagamento' : 'Obrigado pela compra'}
        </h1>
        <p className="mt-3 text-slate-700">
          Seu pedido <span className="font-semibold">{orderResult.id}</span> foi recebido com
          sucesso.
        </p>
        <p className="mt-1 text-sm text-slate-600">
          {requiresExternalPayment ? 'Total para pagamento:' : 'Total aprovado:'}{' '}
          <span className="font-semibold text-slate-900">{formatBRL(orderResult.total)}</span>
        </p>
        <p className="mt-1 text-sm text-slate-600">
          Confirmacao enviada para{' '}
          <span className="font-semibold text-slate-900">{orderResult.customer_email}</span>
        </p>
        {requiresExternalPayment && (
          <div className="mt-4 rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-left text-sm text-amber-900">
            <p className="font-semibold">
              Pagamento online:{' '}
              {PAYMENT_PROVIDER_LABELS[orderResult.payment_provider] ||
                orderResult.payment_provider}
            </p>
            <p className="mt-1">Voce sera redirecionado para o checkout seguro em instantes.</p>
          </div>
        )}
        {orderResult.payment_method_label && (
          <div className="mt-4 rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-left text-sm text-amber-900">
            <p className="font-semibold">
              Pagamento selecionado: {orderResult.payment_method_label}
            </p>
            {orderResult.payment_target && (
              <p className="mt-1">Recebimento: {orderResult.payment_target}</p>
            )}
            {orderResult.payment_instructions && (
              <p className="mt-1">{orderResult.payment_instructions}</p>
            )}
          </div>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {orderResult.payment_checkout_url && (
            <button
              onClick={() => {
                setRedirectingToPayment(true);
                window.location.assign(orderResult.payment_checkout_url);
              }}
              className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
            >
              {redirectingToPayment ? 'Abrindo checkout...' : 'Pagar agora'}
            </button>
          )}
          <button
            onClick={() => navigate('/')}
            className="rounded-full bg-kola px-4 py-2 text-sm font-semibold text-white"
          >
            Voltar para vitrine
          </button>
          <button
            onClick={() => navigate(`/meus-pedidos/${orderResult.id}`)}
            className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800"
          >
            Ver pedido
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="space-y-5">
        <div className="rounded-2xl border border-amber-100 bg-white p-5 shadow-sm">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Checkout</p>
          <h1 className="mt-1 text-2xl font-display font-semibold text-kola">
            Resumo do seu pedido
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            A loja foi resetada. Cadastre novos produtos e meios de pagamento no admin para abrir o
            novo fluxo.
          </p>
        </div>

        <div className="space-y-3">
          {cart.length === 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white px-5 py-8 text-center text-slate-600">
              Carrinho vazio. Escolha suas pecas e volte para finalizar a compra.
            </div>
          )}

          {cart.map((item) => (
            <article
              key={item.cartKey}
              className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <img
                src={item.image}
                alt={item.name}
                className="h-24 w-20 rounded-xl object-cover"
                loading="lazy"
              />
              <div className="flex-1 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
                      {item.category}
                    </p>
                    <h3 className="text-base font-semibold text-slate-900">{item.name}</h3>
                    {item.size && <p className="text-xs text-slate-500">Tamanho {item.size}</p>}
                  </div>
                  <button
                    onClick={() => onRemove(item.cartKey)}
                    className="text-xs font-semibold text-slate-500 hover:text-rose-500"
                  >
                    Remover
                  </button>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <div className="inline-flex items-center rounded-full border border-slate-200">
                    <button
                      onClick={() => onDecrement(item.cartKey)}
                      className="px-3 py-1 text-slate-700"
                    >
                      -
                    </button>
                    <span className="min-w-[2.4rem] text-center text-sm font-semibold">
                      {item.qty}
                    </span>
                    <button
                      onClick={() => onIncrement(item.cartKey)}
                      disabled={item.qty >= (item.stock_quantity ?? item.qty)}
                      className="px-3 py-1 text-slate-700"
                    >
                      +
                    </button>
                  </div>
                  <p className="font-semibold text-slate-900">
                    {formatBRL((item.price ?? 0) * (item.qty ?? 0))}
                  </p>
                </div>
                <p className="text-xs text-slate-500">
                  Disponivel agora: {item.stock_quantity ?? item.qty}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>

      <aside className="h-fit space-y-4 rounded-2xl border border-amber-100 bg-white p-5 shadow-sm">
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <h2 className="text-lg font-display font-semibold text-kola">Dados do cliente</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm text-slate-700">
              Nome completo
              <input
                value={customer.customer_name}
                onChange={(e) => handleCustomerChange('customer_name', e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-kola"
              />
            </label>
            <label className="text-sm text-slate-700">
              Email
              <input
                type="email"
                value={customer.customer_email}
                onChange={(e) => handleCustomerChange('customer_email', e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-kola"
              />
            </label>
            <label className="text-sm text-slate-700">
              Telefone
              <input
                value={customer.customer_phone}
                onChange={(e) => handleCustomerChange('customer_phone', e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-kola"
              />
            </label>
            <label className="text-sm text-slate-700">
              WhatsApp
              <input
                value={customer.customer_whatsapp}
                onChange={(e) => handleCustomerChange('customer_whatsapp', e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-kola"
              />
            </label>
          </div>
        </div>

        <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <h2 className="text-lg font-display font-semibold text-kola">Entrega</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm text-slate-700">
              CEP
              <input
                value={customer.shipping_postal_code}
                onChange={(e) => handleCustomerChange('shipping_postal_code', e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-kola"
              />
            </label>
            <label className="text-sm text-slate-700">
              Estado
              <input
                value={customer.shipping_state}
                onChange={(e) => handleCustomerChange('shipping_state', e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-kola"
              />
            </label>
            <label className="text-sm text-slate-700">
              Cidade
              <input
                value={customer.shipping_city}
                onChange={(e) => handleCustomerChange('shipping_city', e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-kola"
              />
            </label>
            <label className="text-sm text-slate-700 sm:col-span-2">
              Endereco
              <input
                value={customer.shipping_address_line1}
                onChange={(e) => handleCustomerChange('shipping_address_line1', e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-kola"
              />
            </label>
            <label className="text-sm text-slate-700">
              Complemento
              <input
                value={customer.shipping_address_line2}
                onChange={(e) => handleCustomerChange('shipping_address_line2', e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-kola"
              />
            </label>
            <label className="text-sm text-slate-700">
              Referencia
              <input
                value={customer.shipping_reference}
                onChange={(e) => handleCustomerChange('shipping_reference', e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-kola"
              />
            </label>
            <label className="text-sm text-slate-700 sm:col-span-2">
              Observacoes
              <textarea
                value={customer.customer_notes}
                onChange={(e) => handleCustomerChange('customer_notes', e.target.value)}
                rows="3"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-kola"
              />
            </label>
          </div>
        </div>

        <h2 className="text-lg font-display font-semibold text-kola">Pagamento</h2>

        <div className="space-y-2 text-sm text-slate-700">
          <span className="font-semibold text-kola">Como o cliente vai pagar</span>
          {paymentLoading && (
            <p className="rounded-xl bg-slate-50 px-3 py-2 text-slate-500">Carregando metodos...</p>
          )}
          {!paymentLoading && paymentMethods.length === 0 && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-amber-900">
              Nenhum metodo de pagamento ativo. Configure no admin do Django.
            </p>
          )}
          {!paymentLoading &&
            paymentMethods.map((method) => (
              <label
                key={method.code}
                className={`block cursor-pointer rounded-xl border px-3 py-3 ${selectedPaymentMethod === method.code ? 'border-kola bg-amber-50' : 'border-slate-200'}`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="payment_method"
                    value={method.code}
                    checked={selectedPaymentMethod === method.code}
                    onChange={(e) => setSelectedPaymentMethod(e.target.value)}
                    className="mt-1 accent-kola"
                  />
                  <div>
                    <p className="font-semibold text-slate-900">{method.name}</p>
                    {method.account_target && (
                      <p className="text-xs text-slate-500">Receber em: {method.account_target}</p>
                    )}
                    {method.instructions && (
                      <p className="mt-1 text-xs text-slate-600">{method.instructions}</p>
                    )}
                  </div>
                </div>
              </label>
            ))}
        </div>

        <div className="space-y-2 rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
          <div className="flex items-center justify-between">
            <span>Subtotal</span>
            <span>{formatBRL(subtotal)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Frete</span>
            <span>{shipping === 0 ? 'Gratis' : formatBRL(shipping)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Desconto</span>
            <span>- {formatBRL(discount)}</span>
          </div>
          <div className="mt-2 flex items-center justify-between border-t border-slate-200 pt-2 text-base font-semibold text-slate-900">
            <span>Total</span>
            <span>{formatBRL(total)}</span>
          </div>
        </div>

        {error && (
          <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
            {error}
          </p>
        )}

        <button
          disabled={
            cart.length === 0 ||
            (!paymentLoading && paymentMethods.length > 0 && !selectedPaymentMethod)
          }
          onClick={handleSubmitOrder}
          className="w-full rounded-full bg-kola px-4 py-3 text-sm font-semibold text-white transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? 'Confirmando...' : 'Confirmar pedido'}
        </button>
        <button
          onClick={() => navigate('/')}
          className="w-full rounded-full border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-800"
        >
          Continuar comprando
        </button>
      </aside>
    </section>
  );
};

export const PaymentReturnPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const orderId = params.get('order') || '';
  const status = params.get('status') || params.get('collection_status') || 'pending';

  const statusMap = {
    approved: {
      title: 'Pagamento aprovado',
      description: 'O pagamento foi aprovado. Seu pedido segue para confirmacao e preparacao.',
      tone: 'emerald',
    },
    pending: {
      title: 'Pagamento pendente',
      description:
        'Recebemos sua tentativa de pagamento. Assim que houver confirmacao, o pedido sera atualizado.',
      tone: 'amber',
    },
    in_process: {
      title: 'Pagamento em analise',
      description:
        'O pagamento esta em analise pelo provedor. Voce pode acompanhar o pedido na sua conta.',
      tone: 'amber',
    },
    failure: {
      title: 'Pagamento nao concluido',
      description:
        'O checkout foi interrompido ou recusado. Voce pode tentar novamente pelo detalhe do pedido.',
      tone: 'rose',
    },
    rejected: {
      title: 'Pagamento recusado',
      description: 'O pagamento foi recusado. Tente outra forma ou reabra o checkout.',
      tone: 'rose',
    },
  };

  const content = statusMap[status] || statusMap.pending;
  const toneClasses = {
    emerald: 'border-emerald-200 bg-emerald-50 text-emerald-900',
    amber: 'border-amber-200 bg-amber-50 text-amber-900',
    rose: 'border-rose-200 bg-rose-50 text-rose-900',
  };

  return (
    <section className="mx-auto max-w-2xl space-y-5 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <div className={`rounded-xl border px-4 py-4 ${toneClasses[content.tone]}`}>
        <p className="text-xs uppercase tracking-[0.2em]">Retorno do pagamento</p>
        <h1 className="mt-2 text-2xl font-display font-semibold">{content.title}</h1>
        <p className="mt-2 text-sm">{content.description}</p>
      </div>
      {orderId && (
        <div className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
          Pedido relacionado: <span className="font-semibold text-slate-900">{orderId}</span>
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        {orderId && (
          <button
            onClick={() => navigate(`/meus-pedidos/${orderId}`)}
            className="rounded-full bg-kola px-4 py-2 text-sm font-semibold text-white"
          >
            Ver pedido
          </button>
        )}
        <button
          onClick={() => navigate('/')}
          className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-800"
        >
          Voltar para vitrine
        </button>
      </div>
    </section>
  );
};
