import {
  getCartItemKey,
  getStatusLabel,
  readApiError,
  safeReadJson,
  safeWriteJson,
} from './shared';

describe('storefront shared utils', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('gera chave de carrinho com produto e tamanho', () => {
    expect(getCartItemKey('p-01', 'M')).toBe('p-01::M');
    expect(getCartItemKey('p-01')).toBe('p-01::');
  });

  it('retorna fallback quando status nao existe no mapa', () => {
    expect(getStatusLabel('paid', { paid: 'Pago' })).toBe('Pago');
    expect(getStatusLabel('unknown', { paid: 'Pago' })).toBe('unknown');
  });

  it('extrai erro de payload de API', () => {
    expect(readApiError({ detail: 'Falha de validacao' }, 'Erro generico')).toBe(
      'Falha de validacao'
    );
    expect(readApiError({ email: ['Email invalido'] }, 'Erro generico')).toBe('Email invalido');
    expect(readApiError(null, 'Erro generico')).toBe('Erro generico');
  });

  it('salva e le json no localStorage com fallback', () => {
    const payload = { id: 'ord-01', total: 100 };
    safeWriteJson('checkout', payload);

    expect(safeReadJson('checkout', null)).toEqual(payload);
    expect(safeReadJson('chave-inexistente', { ok: false })).toEqual({ ok: false });
  });
});
