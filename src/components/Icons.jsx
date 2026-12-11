// The one icon set (design/refresh/icons/): 24 px grid, 2 px stroke, round caps, colored with
// currentColor. Decorative only: always aria-hidden, the words sit on the control or beside the icon.
// They replace every ⚠ ✓ ↗ ✕ character in the UI.
const PATHS = {
  check: 'M5 12.5l4.5 4.5L19 7.5',
  chevronDown: 'M6 9.5l6 6 6-6',
  chevronLeft: 'M14.5 6l-6 6 6 6',
  chevronRight: 'M9.5 6l6 6-6 6',
  close: 'M7 7l10 10M17 7 7 17',
  copy: 'M9 9h10v10H9zM5 15V5h10',
  external: 'M8 16 16 8M9.5 8H16v6.5',
  filter: 'M4 7h16M7 12h10M10 17h4',
  heart: 'M12 19.5s-7-4.4-7-9.7A3.9 3.9 0 0 1 12 7.4a3.9 3.9 0 0 1 7 2.4c0 5.3-7 9.7-7 9.7z',
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM20 20l-4.8-4.8',
  warning: 'M12 3.5 2.5 20h19L12 3.5zM12 10v4.5M12 17.2v.3',
};

function Icon({ name, size, filled = false, strokeWidth = 2, className }) {
  return (
    <svg aria-hidden="true" focusable="false" className={`icon${className ? ` ${className}` : ''}`} width={size} height={size}
      viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={strokeWidth}
      strokeLinecap="round" strokeLinejoin="round">
      <path d={PATHS[name]} />
    </svg>
  );
}

export const HeartIcon = ({ size = 24, filled = false }) => <Icon name="heart" size={size} filled={filled} />;
export const ChevronDownIcon = ({ size = 16 }) => <Icon name="chevronDown" size={size} />;
export const ChevronLeftIcon = ({ size = 22 }) => <Icon name="chevronLeft" size={size} />;
export const ChevronRightIcon = ({ size = 22 }) => <Icon name="chevronRight" size={size} />;
export const CopyIcon = ({ size = 15 }) => <Icon name="copy" size={size} strokeWidth={1.8} />;
export const FilterIcon = ({ size = 18 }) => <Icon name="filter" size={size} />;
export const CloseIcon = ({ size = 13 }) => <Icon name="close" size={size} strokeWidth={2.6} />;
export const SearchIcon = ({ size = 18 }) => <Icon name="search" size={size} />;
export const CheckIcon = ({ size = 15 }) => <Icon name="check" size={size} strokeWidth={2.4} className="icon--check" />;
export const WarningIcon = ({ size = 16 }) => <Icon name="warning" size={size} strokeWidth={2.1} className="icon--warning" />;
export const ExternalIcon = ({ size = 14 }) => <Icon name="external" size={size} className="icon--external" />;
