import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import App from './App';

describe('App', () => {
  let originalFetch;

  beforeEach(() => {
    originalFetch = global.fetch;
    global.fetch = jest.fn().mockImplementation((url) => {
      if (String(url).includes('/products')) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ items: [] }),
        });
      }
      return Promise.resolve({
        ok: true,
        json: async () => [],
      });
    });
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('renderiza navegacao principal da loja', async () => {
    render(<App />);

    expect(screen.getByRole('link', { name: /NOMA Studio/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Carrinho/i })).toBeInTheDocument();

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalled();
    });
  });
});
