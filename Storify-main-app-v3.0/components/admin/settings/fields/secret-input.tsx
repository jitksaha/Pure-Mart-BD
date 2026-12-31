"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { CheckCircle2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function SecretInput(props: {
  id: string;
  label?: string;
  /** Match the label row height to adjacent fields. */
  labelRowClassName?: string;
  value: string;
  onChange: (value: string) => void;
  onClear?: () => void;
  secretSet?: boolean;
  maskedHint?: string;
  placeholderWhenSet?: string;
  placeholderWhenUnset?: string;
  helperText?: string;
  revealTyped?: boolean;
  onBlur?: () => void;
  invalid?: boolean;
  disabled?: boolean;
}) {
  const t = useTranslations();
  const [focused, setFocused] = useState(false);

  const hasSavedSecret = Boolean(props.secretSet);
  const showingSavedMask = hasSavedSecret && !props.value && !focused;
  const maskedDisplay = props.maskedHint || "••••••••••••••••";

  const displayValue = showingSavedMask ? maskedDisplay : props.value;
  const placeholder = hasSavedSecret
    ? props.maskedHint ||
      (props.placeholderWhenSet ?? t("admin.settings.fields.savedPlaceholder"))
    : props.placeholderWhenUnset;

  const canClear = Boolean(props.onClear && hasSavedSecret);

  return (
    <div className="space-y-1.5">
      {props.label || canClear ? (
        <div
          className={cn(
            "flex items-center justify-between gap-2",
            props.labelRowClassName,
          )}
        >
          {props.label ? <Label htmlFor={props.id}>{props.label}</Label> : <span />}
          {canClear ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-auto px-2 py-0.5 text-xs text-muted-foreground hover:text-destructive"
              onClick={props.onClear}
            >
              {t("common.remove")}
            </Button>
          ) : null}
        </div>
      ) : null}
      <div className="relative">
        <Input
          id={props.id}
          type="text"
          value={displayValue}
          onFocus={() => setFocused(true)}
          onChange={(e) => props.onChange(e.target.value)}
          onBlur={() => {
            setFocused(false);
            props.onBlur?.();
          }}
          disabled={props.disabled}
          aria-invalid={props.invalid || undefined}
          placeholder={placeholder}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          data-1p-ignore="true"
          data-lpignore="true"
          data-form-type="other"
          className={cn(
            props.value && !props.revealTyped && "[-webkit-text-security:disc]",
            showingSavedMask &&
              "border-emerald-300 bg-emerald-50/40 pr-20 font-mono text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/20 dark:text-emerald-200",
          )}
        />
        {showingSavedMask ? (
          <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Saved
          </span>
        ) : null}
      </div>
      {hasSavedSecret && !props.value ? (
        <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
          Saved ({maskedDisplay}) — click to enter a new value if replacing.
        </p>
      ) : null}
      {props.helperText ? (
        <p className="text-xs text-muted-foreground">{props.helperText}</p>
      ) : null}
    </div>
  );
}
