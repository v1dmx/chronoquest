import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 z-[75] max-w-sm border-2 border-[#8A1C17] bg-[#F7E6E4] text-[#5C1410] px-4 py-2.5 shadow-md flex items-center gap-2.5 text-xs font-mono"
    >
      <WifiOff className="w-4 h-4 shrink-0 text-[#8A1C17]" aria-hidden="true" />
      <span>
        Вы в оффлайне. Опись дел и кэш доступны, а проверка этапов восстановится при появлении сети.
      </span>
    </div>
  );
};
