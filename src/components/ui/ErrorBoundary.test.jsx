import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ErrorBoundary from './ErrorBoundary';

const Boom = ({ message = 'Kaboom' }) => {
  throw new Error(message);
};

describe('ErrorBoundary', () => {
  let errorSpy;

  // React logge l'erreur via console.error quand une boundary la capture.
  // On silence pour garder l'output des tests propre.
  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
  });

  it('rend les enfants quand aucune erreur n\'est jetée', () => {
    render(
      <ErrorBoundary>
        <p>All good</p>
      </ErrorBoundary>,
    );
    expect(screen.getByText('All good')).toBeInTheDocument();
  });

  it('affiche le fallback et le message d\'erreur quand un enfant throw', () => {
    render(
      <ErrorBoundary>
        <Boom message="Something failed" />
      </ErrorBoundary>,
    );

    expect(screen.getByText(/Quelque chose s'est cassé/i)).toBeInTheDocument();
    expect(screen.getByText('Something failed')).toBeInTheDocument();
  });

  it('rassure l\'utilisateur sur l\'intégrité des données locales', () => {
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    );
    expect(screen.getByText(/données locales sont intactes/i)).toBeInTheDocument();
  });

  it('expose un bouton Recharger qui appelle window.location.reload', () => {
    const reloadSpy = vi.fn();
    Object.defineProperty(window, 'location', {
      value: { ...window.location, reload: reloadSpy, href: '' },
      writable: true,
    });

    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Recharger/i }));
    expect(reloadSpy).toHaveBeenCalledTimes(1);
  });

  it('le bouton Accueil redirige vers /dashboard', () => {
    const location = { ...window.location, href: '' };
    Object.defineProperty(window, 'location', { value: location, writable: true });

    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Accueil/i }));
    expect(window.location.href).toBe('/dashboard');
  });
});
