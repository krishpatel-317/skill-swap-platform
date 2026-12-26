import { useEffect } from 'react';

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} — SkillSwap` : 'SkillSwap — Trade what you know, learn what you need';
  }, [title]);
}
