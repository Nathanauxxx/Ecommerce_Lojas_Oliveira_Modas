import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import { CheckoutPage, PaymentReturnPage } from './CheckoutFlow';

const cartFixture = [
  {
    id: 'p-01',
    cartKey: 'p-01::M',
    name: 'Parka Teste',
    category: 'Outerwear',
    image: 'https://example.com/parka.jpg',
    size: 'M',
    stock_quantity: 3,
    price: 200,
    qty: 1,
  },
];

const renderCheckout = (props = {}) =>
  render(
    <MemoryRouter>
      <CheckoutPage
        cart={cartFixture}
        onIncrement={jest.fn()}
        onDecrement={jest.fn()}
        onRemove={jest.fn()}
        onOrderPlaced={jest.fn()}
        auth={null}
        authFetch={jest.fn()}
        onRequireLogin={jest.fn()}
        {...props}
      />
    </MemoryRouter>
  );

describe('CheckoutPage', () => {
  let originalFetch;

  beforeEach(() => {
    originalFetch = global.fetch;
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => [
        {
          code: 'pix',
          name: 'Pix',
          payment_type: 'pix',
          instructions: 'Pague por Pix',
          account_target: 'chave@pix',
        },
      ],
    });
  });

  afterEach(() => {
    global.fetch = originalFetch;
    global.__TEST_LOCATION_SEARCH__ = '';
  });

  it('mostra validacao quando campos obrigatorios estao vazios', async () => {
    renderCheckout();

    await waitFor(() => {
      expect(screen.getByRole('radio', { name: /Pix/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Confirmar pedido/i }));

    expect(screen.getByText(/Informe o nome do cliente/i)).toBeInTheDocument();
  });

  it('envia pedido e chama callback de sucesso', async () => {
    const onOrderPlaced = jest.fn();
    const authFetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({
        id: 'ord-1234',
        total: 228,
        customer_email: 'comprador@example.com',
      }),
    });

    renderCheckout({ onOrderPlaced, authFetch });

    await waitFor(() => {
      expect(screen.getByRole('radio', { name: /Pix/i })).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Nome completo/i), {
      target: { value: 'Comprador Teste' },
    });
    fireEvent.change(screen.getByLabelText(/Email/i), {
      target: { value: 'comprador@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/Telefone/i), { target: { value: '11999990000' } });
    fireEvent.change(screen.getByLabelText(/CEP/i), { target: { value: '01001-000' } });
    fireEvent.change(screen.getByLabelText(/Estado/i), { target: { value: 'SP' } });
    fireEvent.change(screen.getByLabelText(/Cidade/i), { target: { value: 'Sao Paulo' } });
    fireEvent.change(screen.getByLabelText(/Endereco/i), { target: { value: 'Rua Exemplo, 123' } });

    fireEvent.click(screen.getByRole('button', { name: /Confirmar pedido/i }));

    await waitFor(() => {
      expect(authFetch).toHaveBeenCalledWith(
        expect.stringContaining('/orders'),
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        })
      );
    });

    expect(onOrderPlaced).toHaveBeenCalled();
  });
});

describe('PaymentReturnPage', () => {
  it('renderiza mensagem de pagamento aprovado', () => {
    global.__TEST_LOCATION_SEARCH__ = '?order=ord-001&status=approved';

    render(
      <MemoryRouter>
        <PaymentReturnPage />
      </MemoryRouter>
    );

    expect(screen.getByText(/Pagamento aprovado/i)).toBeInTheDocument();
    expect(screen.getByText(/ord-001/i)).toBeInTheDocument();
  });
});
