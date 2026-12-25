import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from './App';

test('shows the join form on the home page', () => {
  render(
    <MemoryRouter>
      <App />
    </MemoryRouter>
  );
  expect(screen.getByPlaceholderText('ROOM ID')).toBeInTheDocument();
  expect(screen.getByPlaceholderText('USERNAME')).toBeInTheDocument();
});
