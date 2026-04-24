import React from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useAppContext } from '../../context/AppContext';

const SPAN_CLASSES = {
  single:   'md:col-span-12 lg:col-span-8 lg:col-start-3',
  half:     'md:col-span-6 lg:col-span-6',
  third:    'md:col-span-6 lg:col-span-4',
  twoThird: 'md:col-span-6 lg:col-span-6',
};

const getCardSpan = (index, total) => {
  if (total === 1) return SPAN_CLASSES.single;
  if (total === 2) return SPAN_CLASSES.half;
  if (total === 3) return SPAN_CLASSES.third;
  if (total === 4) return SPAN_CLASSES.half;
  if (total === 5) return index < 3 ? SPAN_CLASSES.third : SPAN_CLASSES.twoThird;
  return SPAN_CLASSES.third; // 6+
};

// --- NOUVEAU : Traducteur de couleurs Jour -> Nuit ---
const getDarkBgClass = (bgClass) => {
  switch (bgClass) {
    case 'bg-slate-50':   return 'bg-slate-50 dark:bg-slate-800/80';
    case 'bg-blue-50':    return 'bg-blue-50 dark:bg-blue-900/20';
    case 'bg-emerald-50': return 'bg-emerald-50 dark:bg-emerald-900/20';
    case 'bg-indigo-50':  return 'bg-indigo-50 dark:bg-indigo-900/20';
    case 'bg-amber-50':   return 'bg-amber-50 dark:bg-amber-900/20';
    case 'bg-rose-50':    return 'bg-rose-50 dark:bg-rose-900/20';
    case 'bg-white': 
    default:              return 'bg-white dark:bg-slate-900/60';
  }
};

const SortableItem = ({ id, index, className, bgColorClass, glowClass, children }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : 1,
    opacity: isDragging ? 0.9 : 1,
  };

  // On calcule le fond et la bordure pour qu'ils soient beaux en mode sombre
  const finalBgClass = getDarkBgClass(bgColorClass);
  const baseBorder = bgColorClass === 'bg-white' ? 'border-slate-200/60 dark:border-slate-800/60' : 'border-transparent dark:border-transparent';

  // Animation d'apparition staggerée — uniforme pour toutes les cards.
  // Appliquée sur le wrapper INTERNE (pas sur setNodeRef) pour ne pas
  // entrer en conflit avec le transform de dnd-kit sur le wrapper externe.
  // fill-mode-both = la card reste masquée jusqu'au déclenchement, puis
  // garde son état final (plus de flash au démontage/remontage).
  const mountAnimationStyle = {
    animationDelay: `${index * 60}ms`,
    animationFillMode: 'both',
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      // Ajout d'une ombre sombre (dark:shadow-black/50) lors du glisser-déposer
      className={`relative group h-full w-full cursor-grab active:cursor-grabbing touch-none ${className} ${
        isDragging ? 'shadow-2xl shadow-slate-900/10 dark:shadow-black/50 ring-2 ring-indigo-500 rounded-[2rem]' : ''
      }`}
    >
      <div
        style={mountAnimationStyle}
        className={`h-full w-full rounded-[2rem] transition-all duration-300 overflow-hidden animate-in fade-in-0 slide-in-from-bottom-2 duration-500 ${finalBgClass} [&>div]:bg-transparent [&>div]:border-transparent [&>div]:shadow-none shadow-sm hover:shadow-xl hover:-translate-y-1 border ${baseBorder} ${glowClass} ${isDragging ? 'pointer-events-none' : ''}`}
      >
        {children}
      </div>
    </div>
  );
};

export const SortableGrid = ({ cardsContent }) => {
  // On aspire tout directement depuis le Cerveau
  const { modules, cardOrder, setCardOrder, cardColors = {}, cardGlows = {} } = useAppContext();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (!active || !over || active.id === over.id) return;

    const oldIndex = cardOrder.indexOf(active.id);
    const newIndex = cardOrder.indexOf(over.id);
    
    if (oldIndex !== -1 && newIndex !== -1) {
      setCardOrder(arrayMove(cardOrder, oldIndex, newIndex));
    }
  };

  const activeCardIds = cardOrder.filter(id => modules[id]);

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={activeCardIds} strategy={rectSortingStrategy}>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pb-24 items-stretch">
          {activeCardIds.map((id, index) => (
            <SortableItem
              key={id}
              id={id}
              index={index}
              className={getCardSpan(index, activeCardIds.length)}
              bgColorClass={cardColors[id] || 'bg-white'}
              glowClass={cardGlows[id] || 'hover:shadow-slate-300/50 hover:border-slate-300 dark:hover:border-slate-700'}
            >
              {cardsContent[id]}
            </SortableItem>
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
};