import { STATUS_META } from '../config/officialData';
import { useTheme } from '../context/ThemeContext';

interface StatusBadgeProps {
  status: string;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const { theme } = useTheme();
  const meta = STATUS_META[status] || {
    label: status,
    color: '#4B5B71',
    bg: '#F0F4F9',
    darkColor: '#9DB0CA',
    darkBg: '#142544',
  };

  return (
    <span
      className="inline-flex items-center whitespace-nowrap shrink-0 px-2 py-0.5 text-xs font-semibold rounded-md"
      style={{
        color: theme === 'dark' ? meta.darkColor : meta.color,
        backgroundColor: theme === 'dark' ? meta.darkBg : meta.bg,
      }}
    >
      {meta.label}
    </span>
  );
}
