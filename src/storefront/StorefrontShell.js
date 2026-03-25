import React from 'react';
import { Link } from 'react-router-dom';
import { formatBRL } from './shared';

export const NavBar = ({
  cartCount,
  onCartToggle,
  isAuthenticated,
  isAdmin,
  onAuthToggle,
  onLogout,
}) => (
  <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/70 backdrop-blur">
    <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-10">
      <Link
        to="/"
        className="flex items-center gap-2 text-lg font-display font-semibold tracking-tight"
      >
        <span
          className="h-8 w-8 rounded-full bg-gradient-to-br from-slate-900 via-slate-700 to-slate-500"
          aria-hidden
        />
        NOMA Studio
      </Link>
      <nav className="hidden items-center gap-6 text-sm font-medium text-slate-700 md:flex">
        <Link to="/" className="transition-colors hover:text-slate-900">
          Novidades
        </Link>
        <Link to="/" className="transition-colors hover:text-slate-900">
          Colecoes
        </Link>
        <Link to="/" className="transition-colors hover:text-slate-900">
          Editorial
        </Link>
        {isAuthenticated && (
          <Link to="/minha-conta" className="transition-colors hover:text-slate-900">
            Minha conta
          </Link>
        )}
        {isAuthenticated && (
          <Link to="/meus-pedidos" className="transition-colors hover:text-slate-900">
            Meus pedidos
          </Link>
        )}
        {isAdmin && (
          <Link to="/gestao/produtos" className="transition-colors hover:text-slate-900">
            Gestao
          </Link>
        )}
      </nav>
      <div className="flex items-center gap-3">
        {isAuthenticated ? (
          <button
            onClick={onLogout}
            className="hidden items-center rounded-full border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-800 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 sm:inline-flex"
          >
            Sair
          </button>
        ) : (
          <button
            onClick={onAuthToggle}
            className="hidden items-center rounded-full border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-800 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 sm:inline-flex"
          >
            Entrar
          </button>
        )}
        <button
          onClick={onCartToggle}
          className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-3.5 py-1.5 text-sm font-semibold text-white shadow-lg shadow-slate-900/10 transition hover:-translate-y-0.5"
        >
          Carrinho
          {cartCount > 0 && (
            <span className="inline-flex h-6 min-w-[1.5rem] items-center justify-center rounded-full bg-white text-xs font-bold text-slate-900">
              {cartCount}
            </span>
          )}
        </button>
      </div>
    </div>
  </header>
);

export const CartDrawer = ({ open, items, total, onClose, onIncrement, onDecrement, onRemove }) => (
  <>
    {open && (
      <div
        className="fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden
      />
    )}
    <aside
      className={`fixed right-0 top-0 z-50 h-full w-full max-w-md transform bg-white shadow-2xl transition-transform duration-300 ${
        open ? 'translate-x-0' : 'translate-x-full'
      }`}
      aria-label="Carrinho"
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Carrinho</p>
          <h3 className="text-lg font-display font-semibold text-slate-900">Itens selecionados</h3>
        </div>
        <button
          onClick={onClose}
          className="rounded-full border border-slate-200 px-3 py-1 text-sm font-semibold text-slate-700 hover:border-slate-300"
        >
          Fechar
        </button>
      </div>

      <div className="flex h-[calc(100%-150px)] flex-col">
        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {items.length === 0 && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-6 text-sm text-slate-700">
              Seu carrinho esta vazio. Adicione alguma peca para continuar.
            </div>
          )}

          {items.map((item) => (
            <div
              key={item.cartKey}
              className="flex gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm"
            >
              <img
                src={item.image}
                alt={item.name}
                className="h-24 w-20 rounded-lg object-cover"
                loading="lazy"
              />
              <div className="flex-1 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
                      {item.category}
                    </p>
                    <p className="text-base font-semibold text-slate-900">{item.name}</p>
                    {item.size && <p className="text-xs text-slate-500">Tamanho {item.size}</p>}
                  </div>
                  <button
                    onClick={() => onRemove(item.cartKey)}
                    className="text-xs font-semibold text-slate-500 hover:text-rose-500"
                  >
                    Remover
                  </button>
                </div>
                <p className="text-sm font-semibold text-slate-900">{formatBRL(item.price)}</p>
                <div className="flex items-center gap-3 text-sm">
                  <div className="inline-flex items-center rounded-full border border-slate-200">
                    <button
                      onClick={() => onDecrement(item.cartKey)}
                      className="px-3 py-1 text-slate-700 hover:text-slate-900"
                    >
                      -
                    </button>
                    <span className="min-w-[2.5rem] text-center font-semibold text-slate-900">
                      {item.qty}
                    </span>
                    <button
                      onClick={() => onIncrement(item.cartKey)}
                      disabled={item.qty >= (item.stock_quantity ?? item.qty)}
                      className="px-3 py-1 text-slate-700 hover:text-slate-900"
                    >
                      +
                    </button>
                  </div>
                  <span className="text-slate-600">
                    Subtotal {formatBRL(item.price * item.qty)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-3 border-t border-slate-200 px-5 py-4">
          <div className="flex items-center justify-between text-sm text-slate-700">
            <span>Total</span>
            <span className="text-lg font-display font-semibold text-slate-900">
              {formatBRL(total)}
            </span>
          </div>
          <Link
            to="/checkout"
            onClick={onClose}
            className={`block w-full rounded-full px-4 py-3 text-center text-sm font-semibold text-white shadow-lg shadow-slate-900/15 transition ${
              items.length === 0
                ? 'pointer-events-none bg-slate-400 opacity-60'
                : 'bg-slate-900 hover:-translate-y-0.5'
            }`}
          >
            Finalizar compra
          </Link>
        </div>
      </div>
    </aside>
  </>
);

export const Footer = () => (
  <footer className="mt-14 border-t border-slate-200 bg-white">
    <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-10">
      <div>
        <p className="text-sm font-semibold text-slate-900">NOMA Studio</p>
        <p className="text-sm text-slate-600">Design atemporal, materias conscientes.</p>
      </div>
      <div className="flex gap-3 text-sm text-slate-600">
        <span>Envio neutro</span>
        <span>Producao local</span>
        <span>Atendimento humano</span>
      </div>
    </div>
  </footer>
);
