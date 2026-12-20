import {
  Children,
  isValidElement,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
} from 'react';
import { CheckIcon, ChevronDownIcon } from './Icons';

interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface SelectProps {
  value?: string;
  onChange?: (event: ChangeEvent<HTMLSelectElement>) => void;
  compact?: boolean;
  disabled?: boolean;
  className?: string;
  'aria-label'?: string;
  children?: ReactNode;
}

function extractOptions(children: ReactNode): SelectOption[] {
  const options: SelectOption[] = [];
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return;
    if (child.type === 'option') {
      const props = child.props as {
        value?: string | number;
        disabled?: boolean;
        children?: ReactNode;
      };
      const rawVal = props.value !== undefined ? String(props.value) : '';
      const label =
        typeof props.children === 'string' || typeof props.children === 'number'
          ? String(props.children)
          : Children.toArray(props.children).join('');
      options.push({
        value: rawVal,
        label: label || rawVal,
        disabled: props.disabled,
      });
    } else if (child.props && typeof child.props === 'object' && 'children' in child.props) {
      options.push(...extractOptions((child.props as { children?: ReactNode }).children));
    }
  });
  return options;
}

export function Select({
  value = '',
  onChange,
  compact = false,
  disabled = false,
  className = '',
  'aria-label': ariaLabel,
  children,
}: SelectProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  const options = useMemo(() => extractOptions(children), [children]);
  const selectedOption =
    options.find((opt) => opt.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;

    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };

    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const handleSelect = (nextValue: string) => {
    setOpen(false);
    if (!onChange || nextValue === value) return;
    const syntheticEvent = {
      target: { value: nextValue },
      currentTarget: { value: nextValue },
    } as ChangeEvent<HTMLSelectElement>;
    onChange(syntheticEvent);
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between gap-sm rounded-sm border border-hairline bg-canvas text-ink text-left transition-colors hover:border-ink focus:outline-none focus:ring-2 focus:ring-accent-blue-info disabled:bg-surface-subtle disabled:text-body-mid disabled:hover:border-hairline ${
          compact ? 'h-[32px] px-sm text-caption' : 'h-[36px] px-md text-body-sm'
        } ${className}`}
      >
        <span className="truncate font-medium">
          {selectedOption?.label ?? '—'}
        </span>
        <ChevronDownIcon
          aria-hidden="true"
          className={`w-3.5 h-3.5 text-body-mid shrink-0 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && !disabled && (
        <ul
          role="listbox"
          aria-label={ariaLabel}
          className="absolute left-0 right-0 top-full mt-xs z-40 rounded-md border border-hairline bg-canvas py-xs shadow-elevated max-h-[220px] overflow-y-auto"
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  disabled={opt.disabled}
                  onClick={() => handleSelect(opt.value)}
                  className={`w-full flex items-center justify-between gap-sm px-md py-sm text-left transition-colors disabled:opacity-40 ${
                    compact ? 'text-caption' : 'text-body-sm'
                  } ${
                    isSelected
                      ? 'bg-surface-subtle font-semibold text-ink'
                      : 'bg-canvas text-body hover:bg-surface-subtle hover:text-ink'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && (
                    <CheckIcon className="w-3.5 h-3.5 text-ink shrink-0" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
