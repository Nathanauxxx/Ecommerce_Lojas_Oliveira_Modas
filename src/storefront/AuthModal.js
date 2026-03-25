import React, { useState } from 'react';
import { API_BASE, readApiError, toUserFriendlyApiError } from './shared';

export default function AuthModal({ open, onClose, onLoginSuccess }) {
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  if (!open) return null;

  const submit = async (event) => {
    event.preventDefault();
    if (loading) return;

    try {
      setLoading(true);
      setError('');
      setNotice('');
      const endpoint = mode === 'login' ? `${API_BASE}/auth/token/` : `${API_BASE}/auth/register/`;
      const payload =
        mode === 'login'
          ? { username, password }
          : { username, email, first_name: firstName, password };
      const res = await fetch(endpoint, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(readApiError(data, 'request_failed'));
      onLoginSuccess?.({
        username: data.user?.username || data.username || username,
        access: data.access,
        is_staff: Boolean(data.user?.is_staff || data.is_staff),
        roles: Array.isArray(data.user?.roles)
          ? data.user.roles
          : Array.isArray(data.roles)
            ? data.roles
            : [],
      });
      if (mode === 'register') {
        setNotice('Conta criada com sucesso.');
      }
      onClose?.();
    } catch (err) {
      if (mode === 'register') {
        setError(
          err.message === 'Usuario ja existe' || err.message === 'Email ja cadastrado'
            ? err.message
            : toUserFriendlyApiError(null, 'Nao foi possivel criar sua conta agora.', null, err)
        );
      } else {
        setError(
          err.message !== 'request_failed'
            ? err.message
            : toUserFriendlyApiError(null, 'Login invalido. Confira usuario e senha.', null, err)
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/40 p-4">
      <div className="w-full max-w-md rounded-2xl border border-amber-100 bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-xl font-display font-semibold text-kola">
            {mode === 'login' ? 'Entrar na conta' : 'Criar conta'}
          </h3>
          <button
            onClick={onClose}
            className="rounded-full border border-slate-200 px-3 py-1 text-sm"
          >
            Fechar
          </button>
        </div>
        <div className="mb-4 inline-flex rounded-full border border-slate-200 bg-slate-50 p-1 text-sm">
          <button
            onClick={() => {
              setMode('login');
              setError('');
              setNotice('');
            }}
            className={`rounded-full px-3 py-1.5 ${mode === 'login' ? 'bg-white text-kola shadow-sm' : 'text-slate-600'}`}
          >
            Entrar
          </button>
          <button
            onClick={() => {
              setMode('register');
              setError('');
              setNotice('');
              setUsername('');
              setPassword('');
            }}
            className={`rounded-full px-3 py-1.5 ${mode === 'register' ? 'bg-white text-kola shadow-sm' : 'text-slate-600'}`}
          >
            Criar conta
          </button>
        </div>
        <form onSubmit={submit} className="space-y-3">
          {mode === 'register' && (
            <label className="block text-sm text-slate-700">
              Nome
              <input
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-kola"
              />
            </label>
          )}
          <label className="block text-sm text-slate-700">
            Usuario
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-kola"
            />
          </label>
          {mode === 'register' && (
            <label className="block text-sm text-slate-700">
              Email
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-kola"
              />
            </label>
          )}
          <label className="block text-sm text-slate-700">
            Senha
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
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
            className="w-full rounded-full bg-kola px-4 py-2.5 text-sm font-semibold text-white"
          >
            {loading
              ? mode === 'login'
                ? 'Entrando...'
                : 'Criando conta...'
              : mode === 'login'
                ? 'Entrar'
                : 'Criar conta'}
          </button>
          {mode === 'register' && (
            <p className="text-xs text-slate-500">O cadastro ja retorna sua sessao autenticada.</p>
          )}
        </form>
      </div>
    </div>
  );
}
