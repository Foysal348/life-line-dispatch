import { useAppStore } from '../store/useAppStore';
import { translate, type MessageKey } from './messages';

export function useT() {
  const language = useAppStore((state) => state.language);
  return (key: MessageKey, values?: Record<string, string | number>) => translate(language, key, values);
}
