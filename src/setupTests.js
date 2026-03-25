import '@testing-library/jest-dom';

global.__TEST_LOCATION_SEARCH__ = '';

jest.mock(
  'react-router-dom',
  () => {
    const mockReact = require('react');
    return {
      __esModule: true,
      BrowserRouter: ({ children }) => mockReact.createElement(mockReact.Fragment, null, children),
      MemoryRouter: ({ children }) => mockReact.createElement(mockReact.Fragment, null, children),
      Routes: ({ children }) => {
        const firstRoute = mockReact.Children.toArray(children)[0];
        return firstRoute?.props?.element ?? null;
      },
      Route: () => null,
      Link: ({ children, to, ...props }) =>
        mockReact.createElement(
          'a',
          { href: typeof to === 'string' ? to : '#', ...props },
          children
        ),
      useNavigate: () => jest.fn(),
      useLocation: () => ({ pathname: '/', search: global.__TEST_LOCATION_SEARCH__ || '' }),
      useParams: () => ({}),
    };
  },
  { virtual: true }
);
