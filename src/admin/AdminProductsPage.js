import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const API_BASE = (process.env.REACT_APP_API_BASE || 'http://127.0.0.1:8000/api').replace(/\/$/, '');

const formatBRL = (value) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value ?? 0);

const createEmptyAdminProduct = () => ({
  product_code: '',
  name: '',
  price: 0,
  category: '',
  colors: [],
  tag: '',
  image: '',
  description: '',
  is_active: true,
  sort_order: 0,
  variants: [{ id: null, size: '', stock_quantity: 0, is_active: true, sort_order: 10 }],
});

const readApiError = (payload, fallback) => {
  if (!payload) return fallback;
  if (typeof payload.detail === 'string' && payload.detail.trim()) return payload.detail.trim();

  for (const value of Object.values(payload)) {
    if (Array.isArray(value) && typeof value[0] === 'string' && value[0].trim())
      return value[0].trim();
    if (typeof value === 'string' && value.trim()) return value.trim();
  }

  return fallback;
};

const parseColors = (value) =>
  String(value || '')
    .split(',')
    .map((color) => color.trim())
    .filter(Boolean);

export default function AdminProductsPage({ auth, authFetch, onRequireLogin, onCatalogRefresh }) {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [editingCode, setEditingCode] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('todos');
  const [categoryFilter, setCategoryFilter] = useState('todas');
  const [form, setForm] = useState(createEmptyAdminProduct);

  const loadAdminProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const profileRes = await authFetch(`${API_BASE}/account/me`);
      if (profileRes.status === 401) {
        onRequireLogin?.();
        throw new Error('auth_required');
      }
      const profile = await profileRes.json().catch(() => ({}));
      if (!profileRes.ok) throw new Error(readApiError(profile, 'profile_failed'));
      const profileRoles = Array.isArray(profile.roles) ? profile.roles : [];
      const canManageCatalog =
        Boolean(profile.is_staff) ||
        profileRoles.some((role) => ['admin', 'gestor', 'operador'].includes(role));
      if (!canManageCatalog) {
        setIsAdmin(false);
        setProducts([]);
        return;
      }

      setIsAdmin(true);
      const productsRes = await authFetch(`${API_BASE}/admin/products`);
      if (productsRes.status === 401) {
        onRequireLogin?.();
        throw new Error('auth_required');
      }
      const payload = await productsRes.json().catch(() => []);
      if (!productsRes.ok) throw new Error(readApiError(payload, 'products_failed'));
      setProducts(Array.isArray(payload) ? payload : []);
    } catch (err) {
      if (err.message === 'auth_required') {
        setError('Faca login novamente para acessar a gestao.');
      } else {
        setError(err.message || 'Nao foi possivel carregar a gestao de produtos.');
      }
    } finally {
      setLoading(false);
    }
  }, [authFetch, onRequireLogin]);

  useEffect(() => {
    if (!auth?.access) return;
    loadAdminProducts();
  }, [auth?.access, loadAdminProducts]);

  const filteredProducts = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();
    return products.filter((product) => {
      const matchesSearch =
        !normalizedSearch ||
        [product.name, product.product_code, product.category].some((value) =>
          String(value || '')
            .toLowerCase()
            .includes(normalizedSearch)
        );
      const matchesStatus =
        statusFilter === 'todos' ||
        (statusFilter === 'ativos' && product.is_active) ||
        (statusFilter === 'inativos' && !product.is_active);
      const matchesCategory = categoryFilter === 'todas' || product.category === categoryFilter;
      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [products, searchTerm, statusFilter, categoryFilter]);

  const categoryOptions = useMemo(
    () => ['todas', ...new Set(products.map((product) => product.category).filter(Boolean))],
    [products]
  );

  const productStats = useMemo(
    () => ({
      total: products.length,
      active: products.filter((product) => product.is_active).length,
      inactive: products.filter((product) => !product.is_active).length,
      lowStock: products.filter((product) => product.available_stock <= 3).length,
    }),
    [products]
  );

  const resetForm = () => {
    setEditingCode(null);
    setForm(createEmptyAdminProduct());
    setNotice('');
    setError('');
  };

  const openEdit = (product) => {
    setEditingCode(product.product_code);
    setForm({
      product_code: product.product_code,
      name: product.name,
      price: product.price,
      category: product.category,
      colors: product.colors || [],
      tag: product.tag || '',
      image: product.image,
      description: product.description,
      is_active: product.is_active,
      sort_order: product.sort_order || 0,
      variants: (product.variants || []).map((variant, index) => ({
        id: variant.id,
        size: variant.size,
        stock_quantity: variant.stock_quantity,
        is_active: variant.is_active,
        sort_order: variant.sort_order ?? (index + 1) * 10,
      })),
    });
    setNotice('');
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const updateFormField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const updateVariantField = (index, field, value) => {
    setForm((current) => ({
      ...current,
      variants: current.variants.map((variant, variantIndex) =>
        variantIndex === index ? { ...variant, [field]: value } : variant
      ),
    }));
  };

  const addVariant = () => {
    setForm((current) => ({
      ...current,
      variants: [
        ...current.variants,
        {
          id: null,
          size: '',
          stock_quantity: 0,
          is_active: true,
          sort_order: (current.variants.length + 1) * 10,
        },
      ],
    }));
  };

  const removeVariant = (index) => {
    setForm((current) => ({
      ...current,
      variants: current.variants.filter((_, variantIndex) => variantIndex !== index),
    }));
  };

  const handleImageUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      setUploadingImage(true);
      setError('');
      const res = await authFetch(`${API_BASE}/admin/uploads/image`, {
        method: 'POST',
        body: formData,
      });
      if (res.status === 401) {
        onRequireLogin?.();
        throw new Error('auth_required');
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(readApiError(data, 'upload_failed'));
      updateFormField('image', data.url);
      setNotice('Imagem enviada com sucesso.');
    } catch (err) {
      setError(
        err.message === 'auth_required'
          ? 'Faca login novamente para continuar.'
          : err.message || 'Nao foi possivel enviar a imagem.'
      );
    } finally {
      setUploadingImage(false);
      event.target.value = '';
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;

    const payload = {
      ...form,
      price: Number(form.price) || 0,
      sort_order: Number(form.sort_order) || 0,
      colors: Array.isArray(form.colors) ? form.colors : parseColors(form.colors),
      variants: (form.variants || []).map((variant, index) => ({
        ...(variant.id ? { id: variant.id } : {}),
        size: String(variant.size || '').trim(),
        stock_quantity: Number(variant.stock_quantity) || 0,
        is_active: Boolean(variant.is_active),
        sort_order: Number(variant.sort_order) || (index + 1) * 10,
      })),
    };

    try {
      setSaving(true);
      setError('');
      setNotice('');
      const endpoint = editingCode
        ? `${API_BASE}/admin/products/${editingCode}`
        : `${API_BASE}/admin/products`;
      const method = editingCode ? 'PATCH' : 'POST';
      const res = await authFetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.status === 401) {
        onRequireLogin?.();
        throw new Error('auth_required');
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(readApiError(data, 'save_failed'));
      setNotice(editingCode ? 'Produto atualizado com sucesso.' : 'Produto criado com sucesso.');
      resetForm();
      await loadAdminProducts();
      await onCatalogRefresh?.();
    } catch (err) {
      setError(
        err.message === 'auth_required'
          ? 'Faca login novamente para continuar.'
          : err.message || 'Nao foi possivel salvar o produto.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (productCode) => {
    if (!window.confirm(`Remover o produto ${productCode}?`)) return;
    try {
      setError('');
      setNotice('');
      const res = await authFetch(`${API_BASE}/admin/products/${productCode}`, {
        method: 'DELETE',
      });
      if (res.status === 401) {
        onRequireLogin?.();
        throw new Error('auth_required');
      }
      if (!res.ok && res.status !== 204) {
        const data = await res.json().catch(() => ({}));
        throw new Error(readApiError(data, 'delete_failed'));
      }
      if (editingCode === productCode) resetForm();
      setNotice('Produto removido com sucesso.');
      await loadAdminProducts();
      await onCatalogRefresh?.();
    } catch (err) {
      setError(
        err.message === 'auth_required'
          ? 'Faca login novamente para continuar.'
          : err.message || 'Nao foi possivel remover o produto.'
      );
    }
  };

  const handleToggleActive = async (product) => {
    try {
      setError('');
      setNotice('');
      const res = await authFetch(`${API_BASE}/admin/products/${product.product_code}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !product.is_active }),
      });
      if (res.status === 401) {
        onRequireLogin?.();
        throw new Error('auth_required');
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(readApiError(data, 'toggle_failed'));
      setNotice(`Produto ${data.is_active ? 'ativado' : 'desativado'} com sucesso.`);
      await loadAdminProducts();
      await onCatalogRefresh?.();
    } catch (err) {
      setError(
        err.message === 'auth_required'
          ? 'Faca login novamente para continuar.'
          : err.message || 'Nao foi possivel atualizar o produto.'
      );
    }
  };

  if (!auth?.access) {
    return (
      <section className="rounded-2xl border border-amber-100 bg-white p-6 shadow-sm space-y-4">
        <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Gestao</p>
        <h1 className="text-2xl font-display font-semibold text-kola">Produtos</h1>
        <p className="text-slate-600">
          Faca login com uma conta administrativa para acessar essa area.
        </p>
        <button
          onClick={onRequireLogin}
          className="rounded-full bg-kola px-4 py-2 text-sm font-semibold text-white"
        >
          Entrar
        </button>
      </section>
    );
  }

  if (!loading && !isAdmin) {
    return (
      <section className="rounded-2xl border border-amber-100 bg-white p-6 shadow-sm space-y-4">
        <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Gestao</p>
        <h1 className="text-2xl font-display font-semibold text-kola">Produtos</h1>
        <p className="text-slate-600">Sua conta nao tem permissao administrativa.</p>
        <button
          onClick={() => navigate('/')}
          className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-800"
        >
          Voltar
        </button>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div className="rounded-2xl border border-amber-100 bg-white p-5 shadow-sm">
        <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Gestao</p>
        <h1 className="mt-1 text-2xl font-display font-semibold text-kola">Produtos</h1>
        <p className="mt-2 text-sm text-slate-600">
          Crie, edite, ative ou remova produtos e ajuste variantes de tamanho com estoque.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-amber-100 bg-white p-4 shadow-sm">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Total</p>
          <p className="mt-2 text-2xl font-display font-semibold text-kola">{productStats.total}</p>
        </div>
        <div className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Ativos</p>
          <p className="mt-2 text-2xl font-display font-semibold text-emerald-700">
            {productStats.active}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Inativos</p>
          <p className="mt-2 text-2xl font-display font-semibold text-slate-700">
            {productStats.inactive}
          </p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-white p-4 shadow-sm">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Estoque baixo</p>
          <p className="mt-2 text-2xl font-display font-semibold text-amber-700">
            {productStats.lowStock}
          </p>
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

      <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-display font-semibold text-kola">Lista de produtos</h2>
              <p className="text-sm text-slate-500">
                {filteredProducts.length} item(ns) visivel(is)
              </p>
            </div>
            <button
              onClick={resetForm}
              className="rounded-full border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-800"
            >
              Novo produto
            </button>
          </div>

          <div className="grid gap-3 rounded-2xl border border-amber-100 bg-slate-50 p-4">
            <label className="text-sm text-slate-700">
              Busca
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Nome, codigo ou categoria"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-kola"
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm text-slate-700">
                Status
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-kola"
                >
                  <option value="todos">Todos</option>
                  <option value="ativos">Ativos</option>
                  <option value="inativos">Inativos</option>
                </select>
              </label>
              <label className="text-sm text-slate-700">
                Categoria
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-kola"
                >
                  {categoryOptions.map((option) => (
                    <option key={option} value={option}>
                      {option === 'todas' ? 'Todas' : option}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {loading ? (
            <p className="text-sm text-slate-500">Carregando produtos...</p>
          ) : (
            <div className="space-y-3">
              {filteredProducts.map((product) => (
                <article
                  key={product.product_code}
                  className="rounded-2xl border border-amber-100 bg-slate-50 p-4 space-y-3"
                >
                  <div className="flex items-start gap-3">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="h-20 w-16 rounded-xl object-cover border border-white bg-white"
                    />
                    <div className="flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
                            {product.category}
                          </p>
                          <h3 className="text-base font-semibold text-slate-900">{product.name}</h3>
                          <p className="text-sm text-slate-600">
                            {product.product_code} • {formatBRL(product.price)}
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${product.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'}`}
                        >
                          {product.is_active ? 'Ativo' : 'Inativo'}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-2 text-xs">
                        <span className="rounded-full bg-white px-3 py-1 text-slate-600">
                          {product.available_stock} em estoque
                        </span>
                        <span className="rounded-full bg-white px-3 py-1 text-slate-600">
                          {product.variants?.length || 0} variante(s)
                        </span>
                        {product.available_stock <= 3 && (
                          <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-800">
                            Estoque baixo
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => openEdit(product)}
                      className="rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-slate-900 border border-slate-200"
                    >
                      Editar
                    </button>
                    <button
                      onClick={() => handleToggleActive(product)}
                      className="rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-slate-900 border border-slate-200"
                    >
                      {product.is_active ? 'Desativar' : 'Ativar'}
                    </button>
                    <button
                      onClick={() => handleDelete(product.product_code)}
                      className="rounded-full border border-rose-200 bg-white px-3 py-1.5 text-sm font-semibold text-rose-700"
                    >
                      Remover
                    </button>
                  </div>
                </article>
              ))}
              {filteredProducts.length === 0 && (
                <p className="text-sm text-slate-500">
                  Nenhum produto corresponde aos filtros atuais.
                </p>
              )}
            </div>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-display font-semibold text-kola">
                {editingCode ? 'Editar produto' : 'Novo produto'}
              </h2>
              <p className="text-sm text-slate-500">
                Variantes controlam tamanho, estoque e disponibilidade real.
              </p>
            </div>
            {editingCode && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-full border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-800"
              >
                Cancelar
              </button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm text-slate-700">
              Codigo
              <input
                value={form.product_code}
                onChange={(e) => updateFormField('product_code', e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-kola"
                required
              />
            </label>
            <label className="text-sm text-slate-700">
              Nome
              <input
                value={form.name}
                onChange={(e) => updateFormField('name', e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-kola"
                required
              />
            </label>
            <label className="text-sm text-slate-700">
              Preco
              <input
                type="number"
                min="0"
                value={form.price}
                onChange={(e) => updateFormField('price', e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-kola"
                required
              />
            </label>
            <label className="text-sm text-slate-700">
              Categoria
              <input
                value={form.category}
                onChange={(e) => updateFormField('category', e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-kola"
                required
              />
            </label>
            <label className="text-sm text-slate-700">
              Tag
              <input
                value={form.tag}
                onChange={(e) => updateFormField('tag', e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-kola"
              />
            </label>
            <label className="text-sm text-slate-700">
              Ordem
              <input
                type="number"
                min="0"
                value={form.sort_order}
                onChange={(e) => updateFormField('sort_order', e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-kola"
              />
            </label>
            <label className="text-sm text-slate-700 sm:col-span-2">
              Imagem por URL
              <input
                value={form.image}
                onChange={(e) => updateFormField('image', e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-kola"
                required
              />
            </label>
            <div className="sm:col-span-2 rounded-2xl border border-amber-100 bg-slate-50 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-kola">Upload de imagem</p>
                  <p className="text-xs text-slate-500">
                    Envie JPG, PNG, WEBP ou GIF para preencher automaticamente a URL.
                  </p>
                </div>
                <label className="rounded-full border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 cursor-pointer">
                  {uploadingImage ? 'Enviando...' : 'Selecionar arquivo'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
            <label className="text-sm text-slate-700 sm:col-span-2">
              Cores
              <input
                value={Array.isArray(form.colors) ? form.colors.join(', ') : form.colors}
                onChange={(e) => updateFormField('colors', e.target.value)}
                placeholder="Ex.: Preto, Areia"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-kola"
              />
            </label>
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => updateFormField('is_active', e.target.checked)}
                className="accent-kola"
              />
              Produto ativo
            </label>
            <label className="text-sm text-slate-700 sm:col-span-2">
              Descricao
              <textarea
                value={form.description}
                onChange={(e) => updateFormField('description', e.target.value)}
                rows="4"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-kola"
                required
              />
            </label>
          </div>

          {form.image && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-semibold text-kola">Preview da imagem</p>
              <img
                src={form.image}
                alt={form.name || 'Preview do produto'}
                className="mt-3 h-48 w-full rounded-2xl object-cover border border-white bg-white"
              />
            </div>
          )}

          <div className="space-y-3 rounded-2xl border border-amber-100 bg-slate-50 p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-kola">Variantes</h3>
                <p className="text-xs text-slate-500">
                  Use variantes ativas para refletir tamanhos disponiveis e estoque real.
                </p>
              </div>
              <button
                type="button"
                onClick={addVariant}
                className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-800"
              >
                Adicionar variante
              </button>
            </div>
            {(form.variants || []).map((variant, index) => (
              <div
                key={`${variant.id || 'new'}-${index}`}
                className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2"
              >
                <label className="text-sm text-slate-700">
                  Tamanho
                  <input
                    value={variant.size}
                    onChange={(e) => updateVariantField(index, 'size', e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-kola"
                    required
                  />
                </label>
                <label className="text-sm text-slate-700">
                  Estoque
                  <input
                    type="number"
                    min="0"
                    value={variant.stock_quantity}
                    onChange={(e) => updateVariantField(index, 'stock_quantity', e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-kola"
                    required
                  />
                </label>
                <label className="text-sm text-slate-700">
                  Ordem
                  <input
                    type="number"
                    min="0"
                    value={variant.sort_order}
                    onChange={(e) => updateVariantField(index, 'sort_order', e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-kola"
                  />
                </label>
                <div className="flex items-end justify-between gap-3">
                  <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={variant.is_active}
                      onChange={(e) => updateVariantField(index, 'is_active', e.target.checked)}
                      className="accent-kola"
                    />
                    Variante ativa
                  </label>
                  <button
                    type="button"
                    onClick={() => removeVariant(index)}
                    disabled={form.variants.length === 1}
                    className="rounded-full border border-rose-200 bg-white px-3 py-1.5 text-sm font-semibold text-rose-700 disabled:opacity-50"
                  >
                    Remover
                  </button>
                </div>
              </div>
            ))}
          </div>

          <button
            type="submit"
            disabled={saving || uploadingImage}
            className="w-full rounded-full bg-kola px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            {saving ? 'Salvando...' : editingCode ? 'Salvar alteracoes' : 'Criar produto'}
          </button>
        </form>
      </div>
    </section>
  );
}
