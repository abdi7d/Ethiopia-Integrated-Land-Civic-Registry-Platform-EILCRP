import { LayoutGrid, List } from 'lucide-react';
import { cn } from '../../utils/cn';

// ─── Types ────────────────────────────────────────────────────────────────────

export type ViewMode = 'grid' | 'list';

export interface ViewToggleProps {
  /** Currently active view mode */
  value: ViewMode;
  /** Called when the user switches view */
  onChange: (mode: ViewMode) => void;
  /** Extra class names applied to the root wrapper */
  className?: string;
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Reusable grid / list view toggle.
 *
 * @example
 * const [viewMode, setViewMode] = useState<ViewMode>('grid');
 *
 * <ViewToggle value={viewMode} onChange={setViewMode} />
 */
export const ViewToggle = ({ value, onChange, className }: ViewToggleProps) => {
  return (
    <div
      className={cn('flex items-center gap-0.5 bg-slate-100 p-0.5 rounded', className)}
      role="group"
      aria-label="View mode"
    >
      <button
        onClick={() => onChange('grid')}
        aria-label="Grid view"
        aria-pressed={value === 'grid'}
        className={cn(
          'p-2 rounded transition-colors',
          value === 'grid'
            ? 'bg-white text-[#0d1f3c] shadow-sm'
            : 'text-slate-400 hover:text-slate-600',
        )}
      >
        <LayoutGrid size={15} />
      </button>

      <button
        onClick={() => onChange('list')}
        aria-label="List view"
        aria-pressed={value === 'list'}
        className={cn(
          'p-2 rounded transition-colors',
          value === 'list'
            ? 'bg-white text-[#0d1f3c] shadow-sm'
            : 'text-slate-400 hover:text-slate-600',
        )}
      >
        <List size={15} />
      </button>
    </div>
  );
};

export default ViewToggle;
