import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Moon, CalendarDays, ChevronLeft, History, BookOpen } from 'lucide-react';

import useHealthData from '../hooks/useHealthData';
import BlockEditorModal from '../components/capital24h/BlockEditorModal';
import CapitalHistory from '../components/capital24h/CapitalHistory';
import SleepDashboard from '../components/capital24h/SleepDashboard';
import WeeklyPlanner from '../components/capital24h/WeeklyPlanner';
import DailyReview from '../components/capital24h/DailyReview';
import EditModal from '../components/logistics/EditModal';

import { 
  useLocalStorage, getLogicalDate, calculateHours, 
  DAYS_OF_WEEK, DEFAULT_WEEKLY_BLOCKS, AVAILABLE_COLORS, AVAILABLE_ICONS, ICON_MAP,
  blockOverrideKey, capitalBlockToCalendarEvent,
} from '../utils/capitalHelpers';
import { genId } from '../components/Calendar/calendarHelpers';

const Capital24h = () => {
  const { healthData } = useHealthData();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [activeTab, setActiveTab] = useState('week');

  const logicalDate = getLogicalDate(currentTime);
  const todayName = DAYS_OF_WEEK[logicalDate.getDay() === 0 ? 6 : logicalDate.getDay() - 1]; 

  const [weeklyBlocks, setWeeklyBlocks] = useLocalStorage('life_os_weekly_agenda_v2', DEFAULT_WEEKLY_BLOCKS);
  const [history, setHistory]           = useLocalStorage('life_os_agenda_history_v1', []);

  // ── Tâches logistiques (lecture + écriture pour scheduledTime) ──
  const [maintenance, setMaintenance] = useLocalStorage('life_os_maintenance_v1', []);
  const [adminTasks,  setAdminTasks]  = useLocalStorage('life_os_admin_v1', []);

  // ── Events du Calendar — lecture seule ─────────────────────────────────
  const [calendarEvents, setCalendarEvents] = useLocalStorage('life_os_calendar_events_v1', []);

  // ── Overrides Capital24h par jour (sync bidirectionnel) ──────────────────
  const [blockOverrides, setBlockOverrides] = useLocalStorage('life_os_block_overrides_v1', {});

  // État pour l'édition d'une tâche logistique depuis la timeline
  const [editingTask, setEditingTask] = useState(null);

  const [editingBlock, setEditingBlock] = useState(null);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const handleSaveBlock = (e) => {
    e.preventDefault();
    const targetDay = editingBlock.targetDay || todayName;
    setWeeklyBlocks(prev => {
      const dayBlocks = prev[targetDay] || [];
      let newDayBlocks;
      if (editingBlock.isNew) {
          const { isNew, targetDay: _td, ...newBlock } = editingBlock;
          newDayBlocks = [...dayBlocks, { ...newBlock, id: Date.now() }];
      } else {
          newDayBlocks = dayBlocks.map(b => b.id === editingBlock.id ? editingBlock : b);
      }
      return { ...prev, [targetDay]: newDayBlocks };
    });
    setEditingBlock(null);
  };

  const handleDeleteBlock = () => {
    const targetDay = editingBlock.targetDay || todayName;
    setWeeklyBlocks(prev => {
      const dayBlocks = prev[targetDay] || [];
      return { ...prev, [targetDay]: dayBlocks.filter(b => b.id !== editingBlock.id) };
    });
    setEditingBlock(null);
  };

  // Sauvegarde d'une tâche logistique éditée depuis la timeline
  const handleSaveTask = (type, data) => {
    if (data._source === 'maintenance') {
      setMaintenance(prev => prev.map(t => t.id === data.id ? { ...data } : t));
    } else {
      setAdminTasks(prev => prev.map(t => t.id === data.id ? { ...data } : t));
    }
    setEditingTask(null);
  };

  const handleArchiveDay = () => {
    const dateOptions = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
    const dateStr = logicalDate.toLocaleDateString('fr-FR', dateOptions);
    const existingIndex = history.findIndex(h => h.dateStr === dateStr);
    
    const newEntry = { 
        id: Date.now(), 
        dateStr: dateStr, 
        dateRaw: logicalDate.toISOString(), 
        blocks: [...weeklyBlocks[todayName]] 
    };

    let newHistory = [...history];
    if (existingIndex >= 0) newHistory[existingIndex] = newEntry;
    else newHistory.unshift(newEntry);

    setHistory(newHistory);
    setActiveTab('history');
  };

  // Toutes les tâches logistiques fusionnées (avec _source pour le save)
  const allLogisticsTasks = [
    ...maintenance.map(t => ({ ...t, _source: 'maintenance' })),
    ...adminTasks.map(t => ({
      ...t,
      _source: 'admin',
      task: t.task || t.title || 'Document',
    })),
  ];

  // ── Capital → Calendar : crée/met à jour un event Calendar quand un bloc est déplacé ──
  const handleBlockMoved = (block, newStart, newEnd, isoDate) => {
    const updated = { ...block, startTime: newStart, endTime: newEnd };
    // Créer ou remplacer l'event Calendar lié à ce bloc pour ce jour
    setCalendarEvents(prev => {
      const existing = prev.findIndex(e => e._capitalBlockId === String(block.id) && e.date === isoDate);
      const newEv    = capitalBlockToCalendarEvent(updated, isoDate, genId);
      if (existing >= 0) return prev.map((e, i) => i === existing ? { ...newEv, id: e.id } : e);
      return [newEv, ...prev];
    });
    // Sauvegarder l'override pour que WeeklyPlanner reflète le changement
    setBlockOverrides(prev => ({
      ...prev,
      [blockOverrideKey(isoDate, String(block.id))]: { startTime: newStart, endTime: newEnd },
    }));
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 text-slate-800 dark:text-slate-200 font-sans p-4 md:p-8 relative selection:bg-slate-200 dark:selection:bg-slate-700 transition-colors duration-500" translate="no">
      
      <div className="fixed inset-0 z-0 pointer-events-none opacity-40 dark:hidden transition-opacity duration-500" style={{ backgroundImage: 'radial-gradient(#CBD5E1 1px, transparent 1px)', backgroundSize: '24px 24px' }}></div>
      <div className="fixed inset-0 z-0 pointer-events-none hidden dark:block opacity-60 transition-opacity duration-500" style={{ backgroundImage: 'radial-gradient(#1E293B 1px, transparent 1px)', backgroundSize: '24px 24px' }}></div>

      <BlockEditorModal 
        editingBlock={editingBlock} setEditingBlock={setEditingBlock}
        handleSaveBlock={handleSaveBlock} handleDeleteBlock={handleDeleteBlock}
        AVAILABLE_COLORS={AVAILABLE_COLORS} AVAILABLE_ICONS={AVAILABLE_ICONS} ICON_MAP={ICON_MAP}
        calculateHours={calculateHours}
      />

      {/* EditModal pour tâches logistiques cliquées dans la timeline */}
      <EditModal
        editingItem={editingTask ? { type: 'Tâche', data: editingTask } : null}
        onClose={() => setEditingTask(null)}
        onSave={handleSaveTask}
      />

      <div className="max-w-4xl mx-auto relative z-10">
        
        {/* HEADER */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
          <div className="flex items-center gap-4">
            <Link to="/dashboard" className="p-3 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-all active:scale-95 group">
              <ChevronLeft size={20} className="text-slate-400 group-hover:text-slate-800 dark:group-hover:text-slate-200 transition-colors" />
            </Link>
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white flex items-center gap-3 tracking-tight transition-colors">
                <div className="p-2 bg-slate-900 dark:bg-slate-800 text-white rounded-xl shadow-md transition-colors">
                  <Clock size={20} />
                </div>
                Le Capital 24h
              </h1>
            </div>
          </div>

          <div className="flex p-1.5 bg-slate-200/50 dark:bg-slate-800/50 backdrop-blur-sm rounded-2xl border border-slate-200/50 dark:border-slate-700/50 overflow-x-auto hide-scrollbar transition-colors">
            <button onClick={() => setActiveTab('week')} className={`flex-1 min-w-[110px] flex items-center justify-center gap-2 py-2 px-4 rounded-xl text-sm font-bold transition-all duration-300 ${activeTab === 'week' ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}>
              <CalendarDays size={16} className={activeTab === 'week' ? 'text-indigo-600 dark:text-indigo-400' : ''} /> Semaine
            </button>
            <button onClick={() => setActiveTab('sleep')} className={`flex-1 min-w-[110px] flex items-center justify-center gap-2 py-2 px-4 rounded-xl text-sm font-bold transition-all duration-300 ${activeTab === 'sleep' ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}>
              <Moon size={16} className={activeTab === 'sleep' ? 'text-indigo-600 dark:text-indigo-400' : ''} /> Sommeil
            </button>
            <button onClick={() => setActiveTab('review')} className={`flex-1 min-w-[110px] flex items-center justify-center gap-2 py-2 px-4 rounded-xl text-sm font-bold transition-all duration-300 ${activeTab === 'review' ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}>
              <BookOpen size={16} className={activeTab === 'review' ? 'text-indigo-600 dark:text-indigo-400' : ''} /> Bilan
            </button>
            <button onClick={() => setActiveTab('history')} className={`flex-1 min-w-[110px] flex items-center justify-center gap-2 py-2 px-4 rounded-xl text-sm font-bold transition-all duration-300 ${activeTab === 'history' ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}>
              <History size={16} className={activeTab === 'history' ? 'text-indigo-600 dark:text-indigo-400' : ''} /> Historique
            </button>
          </div>
        </div>

        {/* VUES */}
        {activeTab === 'week' && (
          <WeeklyPlanner 
            currentTime={currentTime} logicalDate={logicalDate} todayName={todayName} 
            healthData={healthData} weeklyBlocks={weeklyBlocks}
            setWeeklyBlocks={setWeeklyBlocks}
            setEditingBlock={setEditingBlock}
            blockOverrides={blockOverrides}
            onBlockMoved={handleBlockMoved}
            logisticsTasks={allLogisticsTasks}
            onTaskClick={setEditingTask}
            calendarEvents={calendarEvents}
          />
        )}
        {activeTab === 'sleep'   && <SleepDashboard />}
        {activeTab === 'review'  && <DailyReview handleArchiveDay={handleArchiveDay} />}
        {activeTab === 'history' && <CapitalHistory history={history} />}

      </div>
    </div>
  );
};

export default Capital24h;