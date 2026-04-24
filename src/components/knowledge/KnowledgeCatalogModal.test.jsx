import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import KnowledgeCatalogModal from './KnowledgeCatalogModal';

// Stub getIcon — on n'a pas besoin de rendre les vraies icônes
const getIcon = () => null;

describe('KnowledgeCatalogModal — master-detail navigation', () => {
  // Chapitre stable pris dans le domaine "Informatique" — si le catalogue
  // change encore un jour, mettre à jour ce label.
  const DOMAIN_TITLE = /Informatique/i;
  const CHAPTER_LABEL = /Architecture d'un ordinateur/i;

  it('clique sur une tuile de domaine → affiche la vue détail (régression du bug "retour instantané au grid")', () => {
    render(
      <KnowledgeCatalogModal
        isOpen={true}
        onClose={vi.fn()}
        onImport={vi.fn()}
        getIcon={getIcon}
        existingDomains={[]}
      />,
    );

    const tile = screen.getByRole('button', { name: DOMAIN_TITLE });
    expect(tile).toBeInTheDocument();

    // Avant clic : chapitres non rendus (ils n'apparaissent qu'en détail)
    expect(screen.queryByText(CHAPTER_LABEL)).not.toBeInTheDocument();

    fireEvent.click(tile);

    // Après clic : vue détail rendue avec les chapitres (ce test attrape le
    // bug historique où l'effect de reset re-déclenchait sur activeDomainTitle)
    expect(screen.getByText(CHAPTER_LABEL)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /retour au catalogue/i })).toBeInTheDocument();
  });

  it('bouton retour → repasse à la vue grid', () => {
    render(
      <KnowledgeCatalogModal
        isOpen={true}
        onClose={vi.fn()}
        onImport={vi.fn()}
        getIcon={getIcon}
        existingDomains={[]}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: DOMAIN_TITLE }));
    expect(screen.getByText(CHAPTER_LABEL)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /retour au catalogue/i }));

    expect(screen.queryByText(CHAPTER_LABEL)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: DOMAIN_TITLE })).toBeInTheDocument();
  });

  it('la sélection dans un domaine persiste après retour au grid', () => {
    render(
      <KnowledgeCatalogModal
        isOpen={true}
        onClose={vi.fn()}
        onImport={vi.fn()}
        getIcon={getIcon}
        existingDomains={[]}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: DOMAIN_TITLE }));
    fireEvent.click(screen.getByRole('button', { name: CHAPTER_LABEL }));

    expect(screen.getByText(/1 chapitre sélectionné/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /retour au catalogue/i }));

    expect(screen.getByText(/1 chapitre sélectionné/i)).toBeInTheDocument();
  });
});
