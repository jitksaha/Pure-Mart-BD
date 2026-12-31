"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Copy, Loader2, Mail, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast-notification";
import { cn } from "@/lib/utils";

interface ChangeEmailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentEmail: string;
  endpoint: string;
  onEmailUpdated: (nextEmail: string) => void;
}

interface PendingChallenge {
  newEmail: string;
  verificationCode: string;
  expiresAt: string;
}

const HOLD_DURATION_MS = 1500;

interface HoldActionButtonProps {
  label: string;
  holdingLabel: string;
  disabled?: boolean;
  loading?: boolean;
  onHoldComplete: () => void;
}

function HoldActionButton({
  label,
  holdingLabel,
  disabled = false,
  loading = false,
  onHoldComplete,
}: HoldActionButtonProps) {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);
  const completedRef = useRef(false);

  const stopHold = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setHolding(false);
    setProgress(0);
  }, []);

  useEffect(() => stopHold, [stopHold]);

  const startHold = useCallback(() => {
    if (disabled || loading || holding) return;
    completedRef.current = false;
    setHolding(true);
    startRef.current = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startRef.current;
      const next = Math.min(1, elapsed / HOLD_DURATION_MS);
      setProgress(next);

      if (next >= 1) {
        rafRef.current = null;
        setHolding(false);
        setProgress(0);
        if (!completedRef.current) {
          completedRef.current = true;
          onHoldComplete();
        }
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [disabled, holding, loading, onHoldComplete]);

  return (
    <Button
      type="button"
      disabled={disabled || loading}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        startHold();
      }}
      onPointerUp={stopHold}
      onPointerLeave={stopHold}
      onPointerCancel={stopHold}
      onKeyDown={(e) => {
        if ((e.key === " " || e.key === "Enter") && !e.repeat) {
          e.preventDefault();
          startHold();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          stopHold();
        }
      }}
      className={cn(
        "relative overflow-hidden select-none touch-none",
        holding && "ring-2 ring-primary/40",
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 origin-left bg-emerald-500/35"
        style={{ transform: `scaleX(${progress})` }}
      />
      <span className="relative z-10 flex items-center">
        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {loading
          ? holdingLabel
          : holding
            ? `${holdingLabel} ${Math.round(progress * 100)}%`
            : label}
      </span>
    </Button>
  );
}

export function ChangeEmailDialog({
  open,
  onOpenChange,
  currentEmail,
  endpoint,
  onEmailUpdated,
}: ChangeEmailDialogProps) {
  const [newEmail, setNewEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [pending, setPending] = useState<PendingChallenge | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) {
      setNewEmail("");
      setCurrentPassword("");
      setVerificationCode("");
      setPending(null);
      setError(null);
      setCopied(false);
      setSubmitting(false);
    }
  }, [open]);

  const handleClose = async (nextOpen: boolean) => {
    if (!nextOpen && pending) {
      fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel" }),
      }).catch(() => {});
    }
    onOpenChange(nextOpen);
  };

  const handleInitiate = useCallback(async () => {
    setError(null);

    const trimmedEmail = newEmail.trim().toLowerCase();
    if (!trimmedEmail) {
      setError("Please enter a new email address.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "initiate",
          newEmail: trimmedEmail,
          currentPassword,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          data?.error || data?.message || "Failed to start email verification",
        );
      }

      const payload = data?.data;
      setPending({
        newEmail: payload?.newEmail || trimmedEmail,
        verificationCode: payload?.verificationCode || "",
        expiresAt: payload?.expiresAt || "",
      });
      setVerificationCode("");
      setCurrentPassword("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to generate verification code",
      );
    } finally {
      setSubmitting(false);
    }
  }, [currentPassword, endpoint, newEmail]);

  const handleConfirm = useCallback(async () => {
    setError(null);

    const code = verificationCode.replace(/\s+/g, "").trim();
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the 6-digit verification code.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "confirm",
          verificationCode: code,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || data?.message || "Verification failed");
      }

      const updatedEmail = data?.data?.email || pending?.newEmail || newEmail;
      toast.success(`Email verified and updated to ${updatedEmail}`);
      setPending(null);
      onEmailUpdated(updatedEmail);
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setSubmitting(false);
    }
  }, [
    endpoint,
    newEmail,
    onEmailUpdated,
    onOpenChange,
    pending?.newEmail,
    verificationCode,
  ]);

  const handleCopyCode = async () => {
    if (!pending?.verificationCode) return;
    try {
      await navigator.clipboard.writeText(pending.verificationCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Unable to copy code automatically.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-semibold">
            {pending ? (
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
            ) : (
              <Mail className="h-4 w-4 text-muted-foreground" />
            )}
            {pending ? "Verify email change" : "Change email address"}
          </DialogTitle>
          <DialogDescription className="text-sm">
            {pending
              ? `Confirm the one-time verification code to update the email to ${pending.newEmail}.`
              : "Authorize and verify a new email address without requiring an SMTP mail server."}
          </DialogDescription>
        </DialogHeader>

        {!pending ? (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Current email</Label>
              <Input
                value={currentEmail}
                disabled
                className="text-sm bg-muted/40"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="change-email-next" className="text-sm font-medium">
                New email address *
              </Label>
              <Input
                id="change-email-next"
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="new.staff@example.com"
                autoComplete="email"
                disabled={submitting}
                className="text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="change-email-password"
                className="text-sm font-medium"
              >
                Enter authorized password *
              </Label>
              <Input
                id="change-email-password"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter authorized password"
                autoComplete="current-password"
                disabled={submitting}
                className="text-sm"
              />
              <p className="text-xs text-muted-foreground">
                Required to confirm you are authorized to change this account&apos;s sign-in email.
              </p>
            </div>

            {error && (
              <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            )}

            <DialogFooter className="gap-2 sm:gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleClose(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <HoldActionButton
                label="Hold to continue"
                holdingLabel="Authorizing..."
                loading={submitting}
                onHoldComplete={handleInitiate}
              />
            </DialogFooter>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-lg bg-emerald-50/70 p-3.5 ring-1 ring-emerald-200 dark:bg-emerald-950/30 dark:ring-emerald-800">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-emerald-800 dark:text-emerald-300">
                    In-app verification code (no SMTP required)
                  </p>
                  <p className="mt-1 font-mono text-xl font-semibold text-emerald-950 dark:text-emerald-100">
                    {pending.verificationCode}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleCopyCode}
                  className="shrink-0"
                >
                  {copied ? (
                    <>
                      <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="mr-1.5 h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </Button>
              </div>
              <p className="mt-2 text-xs text-emerald-700 dark:text-emerald-400">
                Code expires in 15 minutes and was also delivered to the user&apos;s in-app notifications.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="change-email-code" className="text-sm font-medium">
                Enter 6-digit verification code *
              </Label>
              <Input
                id="change-email-code"
                inputMode="numeric"
                maxLength={6}
                value={verificationCode}
                onChange={(e) =>
                  setVerificationCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="6-digit code"
                disabled={submitting}
                className="font-mono text-sm"
              />
            </div>

            {error && (
              <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            )}

            <DialogFooter className="gap-2 sm:gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setPending(null);
                  setError(null);
                }}
                disabled={submitting}
              >
                Back
              </Button>
              <HoldActionButton
                label="Hold to verify & update email"
                holdingLabel="Verifying..."
                loading={submitting}
                onHoldComplete={handleConfirm}
              />
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
