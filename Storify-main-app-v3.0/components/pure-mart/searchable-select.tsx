"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { Search, X } from "lucide-react";

export interface SearchableSelectOption {
  value: string;
  label: string;
}

interface SearchableSelectProps {
  options: readonly (string | SearchableSelectOption)[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  ariaLabel: string;
  allowClear?: boolean;
  disabled?: boolean;
}

export function SearchableSelect({
  options,
  value,
  onChange,
  placeholder = "Select an option",
  searchPlaceholder = "Search...",
  ariaLabel,
  allowClear = false,
  disabled = false,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const rootRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const listId = useId();

  const normalizedOptions = useMemo<SearchableSelectOption[]>(
    () =>
      options.map((opt) =>
        typeof opt === "string" ? { value: opt, label: opt } : opt
      ),
    [options]
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return normalizedOptions;
    return normalizedOptions.filter((opt) =>
      opt.label.toLowerCase().includes(q)
    );
  }, [normalizedOptions, query]);

  const activeOption = useMemo(
    () => normalizedOptions.find((o) => o.value === value) ?? null,
    [normalizedOptions, value]
  );

  const closeMenu = () => {
    setOpen(false);
    setQuery("");
  };

  const openMenu = () => {
    const selectedIdx = normalizedOptions.findIndex((o) => o.value === value);
    setHighlightedIndex(selectedIdx >= 0 ? selectedIdx : 0);
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        closeMenu();
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const el = optionRefs.current[highlightedIndex];
    if (el) {
      el.scrollIntoView({ block: "nearest" });
    }
  }, [highlightedIndex, open]);

  const selectValue = (next: string) => {
    onChange(next);
    closeMenu();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (disabled) return;
    if (!open) {
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
        e.preventDefault();
        openMenu();
      }
      return;
    }

    if (e.key === "Escape") {
      e.preventDefault();
      closeMenu();
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        filteredOptions.length === 0
          ? 0
          : (prev + 1) % filteredOptions.length
      );
      return;
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        filteredOptions.length === 0
          ? 0
          : (prev - 1 + filteredOptions.length) % filteredOptions.length
      );
      return;
    }

    if (e.key === "Home") {
      e.preventDefault();
      setHighlightedIndex(0);
      return;
    }

    if (e.key === "End") {
      e.preventDefault();
      setHighlightedIndex(Math.max(0, filteredOptions.length - 1));
      return;
    }

    if (e.key === "Enter") {
      e.preventDefault();
      const target = filteredOptions[highlightedIndex];
      if (target) {
        selectValue(target.value);
      }
    }
  };

  return (
    <div
      ref={rootRef}
      className="relative w-full text-left"
      onKeyDown={handleKeyDown}
    >
      <div className="relative flex items-center">
        <button
          type="button"
          disabled={disabled}
          aria-label={ariaLabel}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => {
            if (disabled) return;
            if (open) closeMenu();
            else openMenu();
          }}
          className={`flex h-[44px] w-full items-center justify-between gap-2 rounded-[6px] border bg-[var(--pm-surface)] px-3.5 text-left text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--selector-focus-ring)] disabled:cursor-not-allowed disabled:opacity-50 ${
            open
              ? "border-[var(--pm-primary)]"
              : "border-[var(--pm-border)] hover:border-[var(--pm-primary)]"
          }`}
        >
          <span
            className={`truncate font-medium ${
              activeOption
                ? "text-[var(--pm-text)]"
                : "font-normal text-[var(--pm-text-muted)]"
            }`}
          >
            {activeOption ? activeOption.label : placeholder}
          </span>

          <span className="flex shrink-0 items-center gap-1.5">
            {allowClear && activeOption ? (
              <span
                role="button"
                tabIndex={-1}
                aria-label={`Clear ${ariaLabel}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onChange("");
                }}
                className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[var(--selector-muted)] hover:bg-[var(--selector-hover-bg)] hover:text-[var(--selector-text)]"
              >
                <X className="h-3.5 w-3.5" />
              </span>
            ) : null}
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              fill="none"
              className={`h-3.5 w-3.5 text-[var(--selector-muted)] transition-transform duration-150 motion-reduce:transition-none ${
                open ? "rotate-180" : ""
              }`}
            >
              <path
                d="M4 6l4 4 4-4"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </button>
      </div>

      {open ? (
        <div className="absolute left-0 right-0 z-50 mt-1.5 rounded-[var(--selector-radius)] bg-[var(--selector-bg)] p-[var(--selector-pad)] shadow-[0_0_0_1px_var(--selector-ring),var(--selector-shadow)]">
          {/* Compact search input */}
          <div className="relative mb-1 flex items-center px-1 pt-0.5">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 h-3.5 w-3.5 text-[var(--selector-muted)]"
            />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setHighlightedIndex(0);
              }}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="h-8 w-full rounded-[var(--selector-item-radius)] bg-[var(--selector-hover-bg)]/60 pl-8 pr-7 text-sm text-[var(--selector-text)] placeholder:text-[var(--selector-muted)] focus:bg-[var(--selector-hover-bg)] focus:outline-none"
            />
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setHighlightedIndex(0);
                  searchInputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="absolute right-2.5 inline-flex h-5 w-5 items-center justify-center rounded-full text-[var(--selector-muted)] hover:text-[var(--selector-text)]"
              >
                <X className="h-3 w-3" />
              </button>
            ) : null}
          </div>

          <ul
            id={listId}
            role="listbox"
            aria-label={ariaLabel}
            className="flex max-h-[216px] flex-col gap-1 overflow-y-auto py-0.5"
          >
            {filteredOptions.length === 0 ? (
              <li className="px-3 py-2 text-center text-sm text-[var(--selector-muted)]">
                No matching results
              </li>
            ) : (
              filteredOptions.map((opt, idx) => {
                const selected = opt.value === value;
                const highlighted = idx === highlightedIndex;
                return (
                  <li key={opt.value} role="none">
                    <button
                      ref={(el) => {
                        optionRefs.current[idx] = el;
                      }}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      onClick={() => selectValue(opt.value)}
                      className={`flex w-full items-center justify-between gap-3 rounded-[var(--selector-item-radius)] px-3 py-1 text-left text-sm font-medium text-[var(--selector-text)] focus-visible:outline-none ${
                        highlighted
                          ? "bg-[var(--selector-hover-bg)]"
                          : "hover:bg-[var(--selector-hover-bg)] active:bg-[var(--selector-active-bg)]"
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                      <span
                        aria-hidden="true"
                        className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                          selected ? "bg-[var(--selector-check-bg)]" : ""
                        }`}
                      >
                        {selected ? (
                          <svg
                            viewBox="0 0 12 12"
                            fill="none"
                            className="h-2.5 w-2.5 text-[var(--selector-check-fg)]"
                          >
                            <path
                              d="M2.5 6.2L4.9 8.5L9.5 3.6"
                              stroke="currentColor"
                              strokeWidth="2.2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        ) : null}
                      </span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
