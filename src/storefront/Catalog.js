import React from 'react';
import { Link } from 'react-router-dom';
import { formatBRL } from './shared';

export const Hero = () => (
  <section className="relative overflow-hidden rounded-3xl border border-amber-200 bg-gradient-to-br from-kola via-clay to-sunset shadow-[0_25px_60px_-35px_rgba(122,58,30,0.5)]">
    <div
      className="absolute inset-0 opacity-30"
      style={{
        backgroundImage:
          'radial-gradient(circle at 20% 20%, rgba(255,255,255,0.35), transparent 45%), radial-gradient(circle at 80% 0%, rgba(255,255,255,0.25), transparent 35%), radial-gradient(circle at 60% 70%, rgba(255,255,255,0.2), transparent 45%)',
      }}
      aria-hidden
    />
    <div className="relative grid gap-8 px-8 py-12 sm:px-12 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:px-16">
      <div className="space-y-6 text-sand">
        <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-white">
          Nova colecao Afro Modern
        </div>
        <h1 className="text-3xl font-display font-semibold leading-tight text-white sm:text-4xl lg:text-5xl">
          Silhuetas fluidas, raizes afro e energia solar em cada peca.
        </h1>
        <p className="max-w-2xl text-base text-amber-50/90 sm:text-lg">
          Texturas naturais, tons terrosos e detalhes artesanais inspirados no continente africano,
          pensados para um guarda-roupa contemporaneo.
        </p>
        <div className="flex flex-wrap gap-3">
          <button className="inline-flex items-center rounded-full bg-white px-4 py-2 text-sm font-semibold text-kola shadow-lg shadow-black/10 hover:-translate-y-0.5 transition">
            Ver editorial
          </button>
          <button className="inline-flex items-center gap-2 rounded-full border border-white/50 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10 transition">
            Comprar agora
            <span aria-hidden>{'->'}</span>
          </button>
        </div>
        <div className="flex flex-wrap gap-4 text-xs font-medium text-amber-50/90">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1">
            Tecidos naturais
          </span>
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1">
            Feito em comunidade
          </span>
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1">
            Colecao capsula
          </span>
        </div>
      </div>
      <div className="relative">
        <div className="aspect-[4/5] overflow-hidden rounded-2xl border border-white/20 shadow-xl">
          <img
            src="https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1200&q=80"
            alt="Editorial afro"
            className="h-full w-full object-cover"
            loading="lazy"
          />
        </div>
      </div>
    </div>
  </section>
);

export const ProductCard = ({ product }) => (
  <Link
    to={`/produto/${product.id}`}
    className="group block relative overflow-hidden rounded-2xl border border-amber-100 bg-white shadow-[0_20px_50px_-35px_rgba(122,58,30,0.35)] transition hover:-translate-y-1 hover:shadow-[0_30px_70px_-40px_rgba(122,58,30,0.45)]"
  >
    <div className="relative">
      <img
        src={product.image}
        alt={product.name}
        className="h-72 w-full object-cover transition duration-500 group-hover:scale-[1.03]"
        loading="lazy"
      />
      <span className="absolute left-3 top-3 rounded-full bg-sunset px-3 py-1 text-xs font-semibold text-kola shadow-sm">
        {product.tag}
      </span>
    </div>
    <div className="space-y-3 px-4 py-5">
      <div className="flex items-center justify-between text-xs uppercase tracking-wide text-slate-500">
        <span>{product.category}</span>
        <span>{formatBRL(product.price)}</span>
      </div>
      <h3 className="text-lg font-display font-semibold text-slate-900">{product.name}</h3>
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>{product.in_stock ? `${product.available_stock} em estoque` : 'Esgotado'}</span>
        <span>{product.sizes?.length || 0} tamanhos</span>
      </div>
      <div className="flex flex-wrap gap-2 text-xs text-slate-600">
        {product.colors.map((color) => (
          <span key={color} className="rounded-full bg-slate-100 px-3 py-1">
            {color}
          </span>
        ))}
      </div>
      <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-900 hover:border-slate-300 group-hover:-translate-y-0.5 transition">
        Ver detalhes <span aria-hidden>{'->'}</span>
      </span>
    </div>
  </Link>
);

export const ProductGrid = ({
  products,
  loading,
  error,
  category,
  onCategoryChange,
  sortBy,
  onSortChange,
  priceLimit,
  onPriceLimitChange,
  maxPrice,
}) => (
  <section className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Catalogo</p>
        <h2 className="text-2xl font-display font-semibold text-kola">
          Pecas essenciais com estetica afro
        </h2>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-700">
        {['Todos', ...new Set(products.map((p) => p.category))].map((filter) => (
          <button
            key={filter}
            onClick={() => onCategoryChange(filter)}
            className={`rounded-full border px-3 py-1 shadow-sm transition ${
              category === filter
                ? 'border-kola bg-kola text-white'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            {filter}
          </button>
        ))}
      </div>
    </div>

    <div className="grid gap-3 rounded-2xl border border-amber-100 bg-white p-4 md:grid-cols-[1fr_auto_auto] md:items-center">
      <label className="space-y-2 text-sm text-slate-700">
        <span className="font-semibold text-kola">Faixa de preco</span>
        <div className="flex items-center gap-3">
          <input
            type="range"
            min="0"
            max={maxPrice || 1000}
            step="10"
            value={priceLimit}
            onChange={(e) => onPriceLimitChange(Number(e.target.value))}
            className="w-full accent-kola"
          />
          <span className="min-w-24 text-right font-semibold">{formatBRL(priceLimit)}</span>
        </div>
      </label>

      <button
        onClick={() => onPriceLimitChange(maxPrice)}
        className="rounded-full border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:border-slate-300"
      >
        Limpar preco
      </button>

      <label className="flex items-center gap-2 text-sm text-slate-700">
        <span className="font-semibold">Ordenar</span>
        <select
          value={sortBy}
          onChange={(e) => onSortChange(e.target.value)}
          className="rounded-full border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 outline-none ring-kola focus:ring-2"
        >
          <option value="featured">Destaque</option>
          <option value="price-asc">Menor preco</option>
          <option value="price-desc">Maior preco</option>
          <option value="name-asc">Nome A-Z</option>
        </select>
      </label>
    </div>

    {error && (
      <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">
        Nao foi possivel carregar os produtos. Tente novamente mais tarde.
      </div>
    )}

    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {loading
        ? Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-full animate-pulse rounded-2xl border border-slate-200 bg-white"
            >
              <div className="h-72 w-full bg-slate-200/80" />
              <div className="space-y-3 p-4">
                <div className="h-3 w-20 rounded bg-slate-200" />
                <div className="h-4 w-40 rounded bg-slate-200" />
                <div className="h-3 w-24 rounded bg-slate-200" />
                <div className="h-9 w-28 rounded-full bg-slate-200" />
              </div>
            </div>
          ))
        : products.map((product) => <ProductCard key={product.id} product={product} />)}

      {!loading && !error && products.length === 0 && (
        <div className="col-span-full rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-kola">
          Nenhum item encontrado com os filtros aplicados.
        </div>
      )}
    </div>
  </section>
);
