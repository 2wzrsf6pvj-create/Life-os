import React, { useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';

/**
 * SwipeToDelete
 *
 * Enveloppe n'importe quel élément de liste pour lui ajouter
 * le swipe-to-delete sur mobile (glisser vers la gauche).
 *
 * Usage :
 *   <SwipeToDelete onDelete={() => handleDelete(id)}>
 *     <MonItem />
 *   </SwipeToDelete>
 *
 * Props :
 *   onDelete  — callback appelé quand le seuil est atteint
 *   threshold — distance en px pour déclencher (défaut 90)
 *   disabled  — désactive le swipe (ex: en mode édition)
 */
const THRESHOLD = 90;

const SwipeToDelete = ({ onDelete, children, disabled = false }) => {
  const startX    = useRef(null);
  const [offsetX, setOffsetX] = useState(0);

  if (disabled) return <>{children}</>;

  const onTouchStart = (e) => {
    startX.current = e.touches[0].clientX;
  };

  const onTouchMove = (e) => {
    if (startX.current === null) return;
    const diff = startX.current - e.touches[0].clientX;
    if (diff > 0) {
      e.preventDefault(); // empêche le scroll vertical accidentel
      setOffsetX(Math.min(diff, THRESHOLD + 24));
    }
  };

  const onTouchEnd = () => {
    if (offsetX >= THRESHOLD) {
      onDelete();
    }
    setOffsetX(0);
    startX.current = null;
  };

  // Pourcentage d'avancement pour l'opacité du fond rouge
  const progress = Math.min(offsetX / THRESHOLD, 1);

  return (
    <div className="relative overflow-hidden rounded-xl">
      {/* Fond rouge — visible uniquement pendant le swipe */}
      <div
        className="absolute inset-0 flex items-center justify-end pr-5 rounded-xl bg-rose-500"
        style={{ opacity: progress }}
        aria-hidden="true"
      >
        <Trash2 size={18} className="text-white" strokeWidth={2.5} />
      </div>

      {/* Contenu glissant */}
      <div
        style={{
          transform:  `translateX(-${offsetX}px)`,
          transition: offsetX === 0 ? 'transform 0.25s cubic-bezier(0.25,1,0.5,1)' : 'none',
          willChange: 'transform',
        }}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
        {children}
      </div>
    </div>
  );
};

export default SwipeToDelete;