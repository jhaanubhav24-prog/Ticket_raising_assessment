import { labelOf } from '../helpers.js';
import { PRIORITY_ICONS } from '../constants.js';

// Small coloured labels. The colours come from classes in styles.css,
// for example "status-open" or "priority-high".

export function StatusBadge({ status }) {
  return <span className={'badge status-' + status}>{labelOf(status)}</span>;
}

export function PriorityBadge({ priority }) {
  return (
    <span className={'badge priority-' + priority}>
      <span className="priority-icon" aria-hidden="true">{PRIORITY_ICONS[priority] || '•'}</span>
      {labelOf(priority)}
    </span>
  );
}
