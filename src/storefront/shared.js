const EXPLICIT_API_BASE = (process.env.REACT_APP_API_BASE || '').trim();
const API_ORIGIN = (process.env.REACT_APP_API_ORIGIN || 'http://127.0.0.1:8000').replace(
  /\/$/,
  ''
);
const API_VERSION = (process.env.REACT_APP_API_VERSION || 'v1').trim().toLowerCase();

export const API_BASE = (
  EXPLICIT_API_BASE || `${API_ORIGIN}/api/${API_VERSION}`
).replace(/\/$/, '');

export const formatBRL = (value) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value ?? 0);

export const PAYMENT_STATUS_LABELS = {
  pending: 'Pendente',
  awaiting_confirmation: 'Aguardando confirmacao',
  paid: 'Pago',
  failed: 'Falhou',
};

export const PAYMENT_PROVIDER_LABELS = {
  mercadopago: 'Mercado Pago',
};

export const ORDER_STATUS_LABELS = {
  open: 'Em aberto',
  canceled: 'Cancelado',
  fulfilled: 'Concluido',
};

export const INITIAL_CHECKOUT_CUSTOMER = {
  customer_name: '',
  customer_email: '',
  customer_phone: '',
  customer_whatsapp: '',
  shipping_postal_code: '',
  shipping_state: '',
  shipping_city: '',
  shipping_address_line1: '',
  shipping_address_line2: '',
  shipping_reference: '',
  customer_notes: '',
};

export const getStatusLabel = (value, labels) => labels[value] || value || '';

export const getCartItemKey = (productId, size = '') => `${productId}::${size}`;

export const DEFAULT_UI_ERROR = 'Nao foi possivel concluir a operacao agora. Tente novamente.';

const FRIENDLY_ERROR_BY_CODE = {
  authentication_failed: 'Sua sessao expirou. Faca login novamente.',
  permission_denied: 'Voce nao tem permissao para realizar essa acao.',
  not_found: 'Recurso nao encontrado.',
  validation_error: 'Revise os dados informados e tente novamente.',
  conflict: 'Conflito de dados. Atualize a pagina e tente novamente.',
  out_of_stock: 'Algum item ficou sem estoque. Revise seu carrinho.',
  payment_declined: 'Pagamento recusado. Tente outra forma de pagamento.',
  rate_limited: 'Muitas tentativas. Aguarde um momento e tente novamente.',
  internal_server_error: 'Erro interno. Tente novamente em alguns instantes.',
};

export const readApiError = (payload, fallback) => {
  if (!payload) return fallback;
  if (typeof payload?.error?.message === 'string' && payload.error.message.trim()) {
    return payload.error.message.trim();
  }
  if (typeof payload.detail === 'string' && payload.detail.trim()) return payload.detail.trim();

  for (const value of Object.values(payload)) {
    if (Array.isArray(value) && typeof value[0] === 'string' && value[0].trim()) {
      return value[0].trim();
    }
    if (typeof value === 'string' && value.trim()) {
      return value.trim();
    }
  }

  return fallback;
};

export const getApiErrorCode = (payload) => {
  const code = payload?.error?.code;
  return typeof code === 'string' ? code.trim() : '';
};

export const toUserFriendlyApiError = (
  payload,
  fallback = DEFAULT_UI_ERROR,
  statusCode = null,
  networkError = null
) => {
  if (networkError && (networkError.name === 'TypeError' || networkError.name === 'NetworkError')) {
    return 'Sem conexao com o servidor. Verifique sua internet e tente novamente.';
  }

  const apiCode = getApiErrorCode(payload);
  if (apiCode && FRIENDLY_ERROR_BY_CODE[apiCode]) {
    return FRIENDLY_ERROR_BY_CODE[apiCode];
  }

  if (statusCode === 401) return FRIENDLY_ERROR_BY_CODE.authentication_failed;
  if (statusCode === 403) return FRIENDLY_ERROR_BY_CODE.permission_denied;
  if (statusCode === 404) return FRIENDLY_ERROR_BY_CODE.not_found;
  if (statusCode >= 500) return FRIENDLY_ERROR_BY_CODE.internal_server_error;

  return readApiError(payload, fallback);
};

export const FILTERS_STORAGE_KEY = 'noma.filters';
export const CART_STORAGE_KEY = 'noma.cart.v2';
export const AUTH_STORAGE_KEY = 'noma.auth';

export const safeReadJson = (key, fallback) => {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

export const safeWriteJson = (key, value) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota/private mode errors.
  }
};

export const getInitialFilterState = () => {
  const params = new URLSearchParams(window.location.search);
  const saved = safeReadJson(FILTERS_STORAGE_KEY, null);

  const hasUrlFilters = params.has('category') || params.has('sort') || params.has('price');

  if (!hasUrlFilters && saved) {
    return {
      category: saved.category || 'Todos',
      sortBy: saved.sortBy || 'featured',
      price: Number(saved.price) || 0,
    };
  }

  return {
    category: params.get('category') || 'Todos',
    sortBy: params.get('sort') || 'featured',
    price: Number(params.get('price')) || 0,
  };
};

export const readFiltersFromUrl = () => {
  const params = new URLSearchParams(window.location.search);
  return {
    category: params.get('category') || 'Todos',
    sortBy: params.get('sort') || 'featured',
    price: Number(params.get('price')) || 0,
  };
};
