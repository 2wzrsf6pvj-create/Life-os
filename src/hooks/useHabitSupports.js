import { useMemo } from 'react';
import { useLocalStorage } from './useLocalStorage';

/**
 * useHabitSupports — reverse lookup : pour un habitId donné, retourne la
 * liste des facettes (Skills) et chapitres (Knowledge) qui le référencent
 * via leur champ `linkedHabitIds`.
 *
 * @param {string|number} habitId
 * @returns {{
 *   count: number,
 *   labels: string[],      // labels concaténés (facette + chapitre)
 *   summary: string,       // string prêt à afficher ("Méditation · Traits · …")
 * }}
 */
export const useHabitSupports = (habitId) => {
  const [skills]    = useLocalStorage('life_os_skills_v5', []);
  const [knowledge] = useLocalStorage('life_os_knowledge_v1', []);

  return useMemo(() => {
    if (habitId === undefined || habitId === null) {
      return { count: 0, labels: [], summary: '' };
    }
    const target  = String(habitId);
    const labels  = [];

    // Facettes Skills
    skills.forEach((skill) => {
      (skill.subSkills || []).forEach((facet) => {
        const ids = facet.linkedHabitIds ?? [];
        if (ids.some((id) => String(id) === target)) {
          labels.push(facet.label);
        }
      });
    });

    // Chapitres Knowledge
    knowledge.forEach((domain) => {
      (domain.chapters || []).forEach((chapter) => {
        const ids = chapter.linkedHabitIds ?? [];
        if (ids.some((id) => String(id) === target)) {
          labels.push(chapter.label);
        }
      });
    });

    return {
      count: labels.length,
      labels,
      summary: labels.join(' · '),
    };
  }, [habitId, skills, knowledge]);
};
