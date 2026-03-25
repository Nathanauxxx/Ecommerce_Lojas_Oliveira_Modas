import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  API_BASE,
  ORDER_STATUS_LABELS,
  PAYMENT_PROVIDER_LABELS,
  PAYMENT_STATUS_LABELS,
  formatBRL,
  getStatusLabel,
  readApiError,
} from './shared';

export const ProductDetailPage = ({ onAdd }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [selectedSize, setSelectedSize] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        setLoading(true);
        const res = await fetch(`${API_BASE}/products/${id}`, { signal: controller.signal });
        if (!res.ok) throw new Error('failed');
        const data = await res.json();
        setProduct(data);
        setError(false);
      } catch (err) {
        if (err.name !== 'AbortError') setError(true);
      } finally {
        setLoading(false);
      }
    }

    load();
    return () => controller.abort();
  }, [id]);

  useEffect(() => {
    if (!product?.variants?.length) {
      setSelectedSize('');
      return;
    }

    const nextVariant = product.variants.find((variant) => variant.in_stock) || product.variants[0];
    setSelectedSize(nextVariant?.size || '');
  }, [product]);

  if (loading) {
    return (
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="aspect-[4/5] animate-pulse rounded-3xl bg-slate-200" />
        <div className="space-y-4">
          <div className="h-6 w-40 rounded bg-slate-200" />
          <div className="h-10 w-64 rounded bg-slate-200" />
          <div className="h-4 w-48 rounded bg-slate-200" />
          <div className="h-16 w-full rounded bg-slate-200" />
          <div className="h-10 w-32 rounded bg-slate-200" />
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="space-y-4 rounded-2xl border border-rose-200 bg-rose-50 px-6 py-5 text-rose-900">
        <p className="text-lg font-semibold">Produto nao encontrado.</p>
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-white px-3 py-1.5 text-sm font-semibold text-rose-900 hover:border-rose-300"
        >
          Voltar
        </button>
      </div>
    );
  }

  const selectedVariant =
    product.variants?.find((variant) => variant.size === selectedSize) || null;
  const isAddDisabled = !selectedVariant || !selectedVariant.in_stock;

  return (
    <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr]">
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg">
        <img
          src={product.image}
          alt={product.name}
          className="h-full w-full object-cover"
          loading="lazy"
        />
      </div>
      <div className="space-y-6">
        <div className="space-y-3">
          <p className="text-xs uppercase tracking-[0.24em] text-slate-500">{product.category}</p>
          <h1 className="text-3xl font-display font-semibold text-slate-900">{product.name}</h1>
          <p className="text-lg font-semibold text-slate-900">{formatBRL(product.price)}</p>
          <p className="leading-relaxed text-slate-700">{product.description}</p>
        </div>

        <div className="space-y-3">
          <p className="text-sm font-semibold text-slate-900">Cores</p>
          <div className="flex flex-wrap gap-2 text-sm text-slate-700">
            {product.colors.map((color) => (
              <span key={color} className="rounded-full bg-slate-100 px-3 py-1">
                {color}
              </span>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-sm font-semibold text-slate-900">Tamanhos</p>
          <div className="flex flex-wrap gap-2 text-sm text-slate-700">
            {product.variants?.map((variant) => (
              <button
                key={variant.id}
                type="button"
                disabled={!variant.in_stock}
                onClick={() => setSelectedSize(variant.size)}
                className={`rounded-full border px-3 py-1 shadow-sm ${selectedSize === variant.size ? 'border-kola bg-kola text-white' : 'border-slate-200 bg-white'} ${!variant.in_stock ? 'cursor-not-allowed opacity-40' : ''}`}
              >
                {variant.size} {variant.in_stock ? `(${variant.stock_quantity})` : '(Esgotado)'}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
          {selectedVariant?.in_stock
            ? `Estoque disponivel no tamanho ${selectedVariant.size}: ${selectedVariant.stock_quantity} unidade(s).`
            : 'Selecione um tamanho disponivel para continuar.'}
        </div>

        <div className="flex gap-3">
          <button
            onClick={() => onAdd?.(product, selectedVariant)}
            disabled={isAddDisabled}
            className="inline-flex items-center justify-center rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-slate-900/15 transition hover:-translate-y-0.5 disabled:opacity-50"
          >
            {isAddDisabled ? 'Selecione um tamanho disponivel' : 'Adicionar ao carrinho'}
          </button>
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center justify-center rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-900 hover:border-slate-300"
          >
            Voltar
          </button>
        </div>
      </div>
    </div>
  );
};

export const AccountPage = ({
  auth,
  authFetch,
  onRequireLogin,
  onProfileUpdated,
  onAccountDeleted,
}) => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ username: '', email: '', first_name: '', last_name: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!auth?.access) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    async function load() {
      try {
        setLoading(true);
        setError('');
        const res = await authFetch(`${API_BASE}/account/me`, { signal: controller.signal });
        if (res.status === 401) {
          onRequireLogin?.();
          throw new Error('auth_required');
        }
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(readApiError(data, 'failed'));
        setProfile(data);
        setForm({
          username: data.username || '',
          email: data.email || '',
          first_name: data.first_name || '',
          last_name: data.last_name || '',
        });
      } catch (err) {
        if (err.name === 'AbortError') return;
        if (err.message === 'auth_required') setError('Sessao expirada. Faca login novamente.');
        else setError('Nao foi possivel carregar sua conta.');
      } finally {
        setLoading(false);
      }
    }

    load();
    return () => controller.abort();
  }, [auth, authFetch, onRequireLogin]);

  const handleChange = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;

    try {
      setSaving(true);
      setError('');
      setNotice('');
      const res = await authFetch(`${API_BASE}/account/me`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (res.status === 401) {
        onRequireLogin?.();
        throw new Error('auth_required');
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(readApiError(data, 'save_failed'));
      setProfile(data);
      setForm({
        username: data.username || '',
        email: data.email || '',
        first_name: data.first_name || '',
        last_name: data.last_name || '',
      });
      onProfileUpdated?.(data);
      setNotice('Conta atualizada com sucesso.');
    } catch (err) {
      if (err.message === 'auth_required') setError('Sessao expirada. Faca login novamente.');
      else
        setError(
          err.message !== 'save_failed' ? err.message : 'Nao foi possivel salvar sua conta agora.'
        );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (deleting) return;
    if (
      !window.confirm('Tem certeza que deseja excluir sua conta? Essa acao nao pode ser desfeita.')
    ) {
      return;
    }

    try {
      setDeleting(true);
      setError('');
      setNotice('');
      const res = await authFetch(`${API_BASE}/account/me`, { method: 'DELETE' });
      if (res.status === 401) {
        onRequireLogin?.();
        throw new Error('auth_required');
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(readApiError(data, 'delete_failed'));
      }
      onAccountDeleted?.();
      navigate('/');
    } catch (err) {
      if (err.message === 'auth_required') setError('Sessao expirada. Faca login novamente.');
      else
        setError(
          err.message !== 'delete_failed'
            ? err.message
            : 'Nao foi possivel excluir sua conta agora.'
        );
    } finally {
      setDeleting(false);
    }
  };

  if (!auth?.access) {
    return (
      <section className="mx-auto max-w-2xl rounded-2xl border border-amber-100 bg-white p-8 text-center shadow-sm">
        <h1 className="text-2xl font-display font-semibold text-kola">Minha conta</h1>
        <p className="mt-2 text-slate-700">
          Entre na sua conta para editar seus dados e acompanhar seu cadastro.
        </p>
        <button
          onClick={onRequireLogin}
          className="mt-4 rounded-full bg-kola px-4 py-2 text-sm font-semibold text-white"
        >
          Entrar
        </button>
      </section>
    );
  }

  if (loading) return <p className="text-slate-600">Carregando sua conta...</p>;

  return (
    <section className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-amber-100 bg-white p-5 shadow-sm"
      >
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Minha conta</p>
          <h1 className="mt-1 text-2xl font-display font-semibold text-kola">Dados do cliente</h1>
          <p className="mt-2 text-sm text-slate-600">
            Mantenha seus dados corretos para contato, historico e operacao do pedido.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm text-slate-700">
            Nome
            <input
              value={form.first_name}
              onChange={(e) => handleChange('first_name', e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-kola"
            />
          </label>
          <label className="block text-sm text-slate-700">
            Sobrenome
            <input
              value={form.last_name}
              onChange={(e) => handleChange('last_name', e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-kola"
            />
          </label>
        </div>

        <label className="block text-sm text-slate-700">
          Usuario
          <input
            value={form.username}
            onChange={(e) => handleChange('username', e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-kola"
          />
        </label>

        <label className="block text-sm text-slate-700">
          Email
          <input
            type="email"
            value={form.email}
            onChange={(e) => handleChange('email', e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-kola"
          />
        </label>

        {notice && (
          <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            {notice}
          </p>
        )}
        {error && (
          <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="rounded-full bg-kola px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
        >
          {saving ? 'Salvando...' : 'Salvar alteracoes'}
        </button>
      </form>

      <aside className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Resumo</p>
          <h2 className="mt-1 text-xl font-display font-semibold text-slate-900">Conta ativa</h2>
        </div>
        <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">
          <p>
            <span className="font-semibold text-slate-900">Cliente:</span>{' '}
            {[profile?.first_name, profile?.last_name].filter(Boolean).join(' ') || 'Nao informado'}
          </p>
          <p className="mt-2">
            <span className="font-semibold text-slate-900">Usuario:</span> {profile?.username}
          </p>
          <p className="mt-2">
            <span className="font-semibold text-slate-900">Email:</span> {profile?.email}
          </p>
        </div>
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
          <p className="font-semibold">Zona de risco</p>
          <p className="mt-1">Se voce excluir a conta, o acesso sera encerrado imediatamente.</p>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="mt-3 rounded-full border border-rose-300 bg-white px-4 py-2 font-semibold text-rose-700 disabled:opacity-60"
          >
            {deleting ? 'Excluindo...' : 'Excluir conta'}
          </button>
        </div>
      </aside>
    </section>
  );
};

export const MyOrdersPage = ({ auth, authFetch, onRequireLogin }) => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!auth?.access) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    async function load() {
      try {
        setLoading(true);
        setError('');
        const res = await authFetch(`${API_BASE}/orders/me`, { signal: controller.signal });
        if (res.status === 401) {
          onRequireLogin?.();
          throw new Error('auth_required');
        }
        if (!res.ok) throw new Error('failed');
        const data = await res.json();
        setOrders(Array.isArray(data) ? data : data.value || []);
      } catch (err) {
        if (err.name === 'AbortError') return;
        if (err.message === 'auth_required') setError('Sessao expirada. Faca login novamente.');
        else setError('Nao foi possivel carregar seus pedidos.');
      } finally {
        setLoading(false);
      }
    }

    load();
    return () => controller.abort();
  }, [auth, authFetch, onRequireLogin]);

  if (!auth?.access) {
    return (
      <section className="mx-auto max-w-2xl rounded-2xl border border-amber-100 bg-white p-8 text-center shadow-sm">
        <h1 className="text-2xl font-display font-semibold text-kola">Meus pedidos</h1>
        <p className="mt-2 text-slate-700">Entre na sua conta para visualizar seu historico.</p>
        <button
          onClick={onRequireLogin}
          className="mt-4 rounded-full bg-kola px-4 py-2 text-sm font-semibold text-white"
        >
          Entrar
        </button>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-display font-semibold text-kola">Meus pedidos</h1>
      {loading && <p className="text-slate-600">Carregando pedidos...</p>}
      {error && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
          {error}
        </p>
      )}
      {!loading && !error && orders.length === 0 && (
        <p className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-slate-700">
          Voce ainda nao fez pedidos.
        </p>
      )}
      <div className="space-y-3">
        {orders.map((order) => (
          <article
            key={order.id}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-slate-900">Pedido {order.id}</p>
              <div className="flex items-center gap-3">
                <p className="text-sm text-slate-600">Total {formatBRL(order.total)}</p>
                <Link
                  to={`/meus-pedidos/${order.id}`}
                  className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700"
                >
                  Ver detalhe
                </Link>
              </div>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {new Date(order.created_at).toLocaleString('pt-BR')}
            </p>
            {(order.payment_method_label || order.payment_status) && (
              <p className="mt-1 text-xs text-slate-500">
                {order.payment_method_label
                  ? `Pagamento: ${order.payment_method_label}`
                  : 'Pagamento pendente'}
                {order.payment_status
                  ? ` - Pagamento: ${getStatusLabel(order.payment_status, PAYMENT_STATUS_LABELS)}`
                  : ''}
                {order.order_status
                  ? ` - Pedido: ${getStatusLabel(order.order_status, ORDER_STATUS_LABELS)}`
                  : ''}
              </p>
            )}
            <div className="mt-3 space-y-1 text-sm text-slate-700">
              {order.items?.map((item) => (
                <div key={`${order.id}-${item.id}`} className="flex items-center justify-between">
                  <span>
                    {item.name} {item.size ? `- ${item.size}` : ''} x{item.qty}
                  </span>
                  <span>{formatBRL((item.unit_price ?? 0) * (item.qty ?? 0))}</span>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};

export const OrderDetailPage = ({ auth, authFetch, onRequireLogin, onRepeatOrder }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [canceling, setCanceling] = useState(false);

  useEffect(() => {
    if (!auth?.access) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    async function load() {
      try {
        setLoading(true);
        setError('');
        const res = await authFetch(`${API_BASE}/orders/me/${id}`, { signal: controller.signal });
        if (res.status === 401) {
          onRequireLogin?.();
          throw new Error('auth_required');
        }
        if (res.status === 404) throw new Error('not_found');
        if (!res.ok) throw new Error('failed');
        const data = await res.json();
        setOrder(data);
      } catch (err) {
        if (err.name === 'AbortError') return;
        if (err.message === 'auth_required') setError('Sessao expirada. Faca login novamente.');
        else if (err.message === 'not_found') setError('Pedido nao encontrado.');
        else setError('Nao foi possivel carregar esse pedido.');
      } finally {
        setLoading(false);
      }
    }

    load();
    return () => controller.abort();
  }, [auth, authFetch, id, onRequireLogin]);

  if (!auth?.access) {
    return (
      <section className="mx-auto max-w-2xl rounded-2xl border border-amber-100 bg-white p-8 text-center shadow-sm">
        <h1 className="text-2xl font-display font-semibold text-kola">Detalhe do pedido</h1>
        <p className="mt-2 text-slate-700">Entre na sua conta para ver este pedido.</p>
        <button
          onClick={onRequireLogin}
          className="mt-4 rounded-full bg-kola px-4 py-2 text-sm font-semibold text-white"
        >
          Entrar
        </button>
      </section>
    );
  }

  if (loading) return <p className="text-slate-600">Carregando pedido...</p>;

  if (error) {
    return (
      <div className="space-y-4">
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
          {error}
        </p>
        <button
          onClick={() => navigate('/meus-pedidos')}
          className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-800"
        >
          Voltar para pedidos
        </button>
      </div>
    );
  }

  const canCancel = order?.order_status !== 'canceled' && order?.payment_status !== 'paid';

  const handleCancelOrder = async () => {
    if (!order || canceling) return;
    if (!window.confirm(`Deseja cancelar o pedido ${order.id}?`)) return;

    try {
      setCanceling(true);
      setError('');
      setNotice('');
      const res = await authFetch(`${API_BASE}/orders/me/${order.id}/cancel`, { method: 'POST' });
      if (res.status === 401) {
        onRequireLogin?.();
        throw new Error('auth_required');
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(readApiError(data, 'cancel_failed'));
      setOrder(data);
      setNotice('Pedido cancelado com sucesso.');
    } catch (err) {
      if (err.message === 'auth_required') setError('Sessao expirada. Faca login novamente.');
      else
        setError(
          err.message !== 'cancel_failed'
            ? err.message
            : 'Nao foi possivel cancelar esse pedido agora.'
        );
    } finally {
      setCanceling(false);
    }
  };

  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-amber-100 bg-white p-5 shadow-sm">
        <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Pedido</p>
        <h1 className="text-2xl font-display font-semibold text-kola">{order.id}</h1>
        <p className="mt-1 text-sm text-slate-600">
          {new Date(order.created_at).toLocaleString('pt-BR')}
        </p>
        {(order.payment_method_label || order.payment_status) && (
          <p className="mt-2 text-sm text-slate-700">
            {order.payment_method_label
              ? `Pagamento: ${order.payment_method_label}`
              : 'Pagamento nao informado'}
            {order.payment_status
              ? ` - Pagamento: ${getStatusLabel(order.payment_status, PAYMENT_STATUS_LABELS)}`
              : ''}
            {order.order_status
              ? ` - Pedido: ${getStatusLabel(order.order_status, ORDER_STATUS_LABELS)}`
              : ''}
          </p>
        )}
        {order.payment_provider && (
          <p className="mt-1 text-sm text-slate-600">
            Checkout: {PAYMENT_PROVIDER_LABELS[order.payment_provider] || order.payment_provider}
          </p>
        )}
        {order.canceled_at && (
          <p className="mt-1 text-sm text-rose-700">
            Cancelado em {new Date(order.canceled_at).toLocaleString('pt-BR')}
          </p>
        )}
        {order.payment_target && (
          <p className="mt-1 text-sm text-slate-600">Receber em: {order.payment_target}</p>
        )}
        {order.payment_instructions && (
          <p className="mt-1 text-sm text-slate-600">{order.payment_instructions}</p>
        )}
        <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
          <p>
            <span className="font-semibold text-slate-900">Cliente:</span> {order.customer_name}
          </p>
          <p className="mt-1">
            <span className="font-semibold text-slate-900">Email:</span> {order.customer_email}
          </p>
          <p className="mt-1">
            <span className="font-semibold text-slate-900">Telefone:</span> {order.customer_phone}
          </p>
          {order.customer_whatsapp && (
            <p className="mt-1">
              <span className="font-semibold text-slate-900">WhatsApp:</span>{' '}
              {order.customer_whatsapp}
            </p>
          )}
          <p className="mt-3">
            <span className="font-semibold text-slate-900">Entrega:</span>{' '}
            {order.shipping_address_line1}
          </p>
          <p className="mt-1">
            {[order.shipping_city, order.shipping_state].filter(Boolean).join(' / ')} -{' '}
            {order.shipping_postal_code}
          </p>
          {order.shipping_address_line2 && (
            <p className="mt-1">Complemento: {order.shipping_address_line2}</p>
          )}
          {order.shipping_reference && (
            <p className="mt-1">Referencia: {order.shipping_reference}</p>
          )}
          {order.customer_notes && <p className="mt-1">Observacoes: {order.customer_notes}</p>}
        </div>
      </div>
      {notice && (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {notice}
        </p>
      )}
      {error && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
          {error}
        </p>
      )}
      <div className="space-y-3">
        {order.items?.map((item) => (
          <article
            key={`${item.id}-${item.size || 'sem-tamanho'}`}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="font-semibold text-slate-900">
                {item.name} {item.size ? `- ${item.size}` : ''}
              </p>
              <p className="text-sm text-slate-600">x{item.qty}</p>
            </div>
            <p className="mt-1 text-sm text-slate-700">
              Subtotal {formatBRL((item.unit_price ?? 0) * (item.qty ?? 0))}
            </p>
          </article>
        ))}
      </div>
      <div className="space-y-1 rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-700 shadow-sm">
        <div className="flex items-center justify-between">
          <span>Subtotal</span>
          <span>{formatBRL(order.subtotal)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span>Frete</span>
          <span>{formatBRL(order.shipping)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span>Desconto</span>
          <span>- {formatBRL(order.discount)}</span>
        </div>
        <div className="mt-2 flex items-center justify-between border-t border-slate-200 pt-2 text-base font-semibold text-slate-900">
          <span>Total</span>
          <span>{formatBRL(order.total)}</span>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        {order.payment_checkout_url &&
          order.payment_status !== 'paid' &&
          order.order_status !== 'canceled' && (
            <button
              onClick={() => window.location.assign(order.payment_checkout_url)}
              className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
            >
              Continuar pagamento
            </button>
          )}
        <button
          onClick={() => {
            onRepeatOrder?.(order.items || []);
            navigate('/checkout');
          }}
          className="rounded-full bg-kola px-4 py-2 text-sm font-semibold text-white"
        >
          Repetir compra
        </button>
        {canCancel && (
          <button
            onClick={handleCancelOrder}
            disabled={canceling}
            className="rounded-full border border-rose-200 bg-white px-4 py-2 text-sm font-semibold text-rose-700 disabled:opacity-60"
          >
            {canceling ? 'Cancelando...' : 'Cancelar pedido'}
          </button>
        )}
      </div>
    </section>
  );
};
