import React, { useState } from 'react';
import { MapPin, Shield, TrendingUp } from 'lucide-react';

// Fix #1 : MoreHorizontal retiré car non branché et conflictuel avec le onClick de la carte

const DealCard = ({ deal, active, secure, onMove, onClick, config }) => {

  // Fix #3 : Détection du drag pour ne pas déclencher onClick après un glissement
  const [isDragging, setIsDragging] = useState(false);

  const handleDragStart = (e) => {
    e.dataTransfer.setData('dealId', deal.id.toString());
    setIsDragging(true);
  };

  const handleDragEnd = () => {
    setIsDragging(false);
  };

  const handleClick = () => {
    if (!isDragging && onClick) onClick();
  };

  // Fix #2 : Couleur active footer calculée proprement sans double replace inutile
  const activeFooterClass = active && config.colColors?.[1]
    ? config.colColors[1].replace('100', '50') + ' -mx-4 -mb-4 p-4 rounded-b-xl'
    : '';

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onClick={handleClick}
      className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 hover:shadow-md transition-all group relative animate-in fade-in slide-in-from-bottom-2 duration-300 cursor-pointer"
    >

      {/* Header */}
      <div className="flex justify-between items-start mb-2">
        <div className="font-bold text-slate-800">{deal.name}</div>
      </div>

      {/* Info standard */}
      <div className="flex items-center gap-2 text-xs text-slate-500 mb-3">
        <MapPin size={12} /> {deal.location}
        <span className="text-slate-300">•</span>
        <span className="font-semibold text-slate-700">{deal.price}</span>
      </div>

      {/* Champs sur-mesure du métier */}
      {config.customFields && config.customFields.length > 0 && (
        <div className="flex flex-col gap-1.5 mb-3 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
          {config.customFields.map(field => {
            if (deal[field.id]) {
              return (
                <div key={field.id} className="text-[10px] font-bold text-slate-500 uppercase flex justify-between items-center">
                  <span>{field.label}</span>
                  <span className={`${config.colorTheme} text-right ml-2 truncate`}>{deal[field.id]}</span>
                </div>
              );
            }
            return null;
          })}
        </div>
      )}

      {/* Tags */}
      <div className="flex flex-wrap gap-1 mb-3">
        {deal.tags && deal.tags.map(tag => (
          <span key={tag} className="px-1.5 py-0.5 bg-white text-slate-500 text-[10px] font-medium rounded border border-slate-200 shadow-sm">
            {tag}
          </span>
        ))}
      </div>

      {/* Footer */}
      {/* Fix #2 : Classe active calculée proprement */}
      <div className={`mt-3 pt-3 border-t border-slate-50 flex justify-between items-center ${activeFooterClass}`}>
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
          {secure
            ? <Shield size={14} className="text-green-500" />
            : <TrendingUp size={14} className={active ? config.colorTheme : "text-slate-400"} />
          }
          {/* Fix #4 : Troncature relative plutôt que hardcodée */}
          <span className="truncate max-w-[40%] md:max-w-[120px]">{deal.nextAction}</span>
        </div>

        {!secure && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              if (onMove) onMove();
            }}
            className={`text-[10px] font-bold uppercase tracking-wider text-slate-400 hover:${config.colorTheme} px-2 py-1 rounded transition-colors`}
          >
            Suivant →
          </button>
        )}
      </div>
    </div>
  );
};

export default DealCard;