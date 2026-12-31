"use client";

import { useLocaleHref } from "@/hooks/use-locale-navigation";
import Link from "@/components/language/link";
import { useState } from "react";
import { useRouter } from "@/hooks/use-locale-navigation";
import { useForm } from "react-hook-form";
import { useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2, Lock, Mail, Smartphone, User } from "lucide-react";

import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { signInWithFacebook, signInWithGoogle, signUp } from "@/lib/auth/auth-client";
import {
  describeAuthError,
  type AuthErrorPayload,
  type Translate,
} from "@/lib/auth/auth-error-message";
import { RegisterSchema, type RegisterInput } from "@/lib/validations/auth";
import { FacebookIcon, GoogleIcon } from "@/components/auth/oauth-icons";
import type { OAuthEnabled } from "@/components/auth/login-form";

/**
 * Sign-up, minus any chrome — the counterpart to `login-form.tsx`. Shared by
 * the /register page and the storefront's account drawer.
 */

interface UseRegisterFormOptions {
  locale: string;
  /**
   * Server-rendered: when the store requires email verification, a new account
   * has no session yet and must be sent to /verify-email instead.
   */
  emailVerificationRequired: boolean;
  /** Sanitized same-origin path to land on once the account is usable. */
  redirectTo?: string | null;
  /** Runs before each attempt, so a host can clear banners it owns. */
  onAttempt?: () => void;
  /** Runs once sign-up succeeds, just before the route change. */
  onSuccess?: () => void;
}

export function useRegisterForm({
  locale,
  emailVerificationRequired,
  redirectTo = null,
  onAttempt,
  onSuccess,
}: UseRegisterFormOptions) {
  const t = useTranslations();
  const router = useRouter();

  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isFacebookLoading, setIsFacebookLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<RegisterInput>({
    resolver: zodResolver(RegisterSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
    },
  });

  const onSubmit = async (data: RegisterInput) => {
    setIsLoading(true);
    setError(null);
    onAttempt?.();

    try {
      const result = await signUp.email({
        name: data.name,
        email: data.email,
        password: data.password,
        callbackURL: localeHref(`/${locale}/email-verified`),
      });

      if (result.error) {
        // Better Auth's own request limit answers a bare, English 429; the
        // sign-in form already words it in the visitor's language.
        setError(
          result.error.status === 429
            ? describeAuthError(
                result.error as unknown as AuthErrorPayload,
                t as unknown as Translate,
              )
            : result.error.message || t("common.error"),
        );
        return;
      }

      const signUpData = result.data as unknown as {
        token?: string | null;
      };
      // Server-rendered flag, with the sign-up response as a cross-check —
      // better-auth returns a null token when it deferred the session until
      // the email is verified.
      const verificationRequired =
        emailVerificationRequired || signUpData?.token === null;

      onSuccess?.();
      router.push(
        verificationRequired
          ? `/${locale}/verify-email?email=${encodeURIComponent(data.email)}`
          : (redirectTo ?? `/${locale}/role-redirect`),
      );
      // Signed in now: drop the router's cached pages, as sign-in does. Back
      // would otherwise restore this form from the cache without asking the
      // server, which sends a signed-in visitor on.
      if (!verificationRequired) router.refresh();
    } catch {
      setError(t("common.error"));
    } finally {
      setIsLoading(false);
    }
  };

  const localeHref = useLocaleHref();
  const oauthCallbackUrl = () =>
    localeHref(
      `/${locale}/role-redirect${
        redirectTo ? `?redirect=${encodeURIComponent(redirectTo)}` : ""
      }`,
    );

  const handleGoogleSignIn = async () => {
    setIsGoogleLoading(true);
    setError(null);
    onAttempt?.();
    try {
      const callbackURL = oauthCallbackUrl();
      await signInWithGoogle({
        callbackURL,
        newUserCallbackURL: callbackURL,
        errorCallbackURL: localeHref(`/${locale}/login`),
      });
      // OAuth redirects automatically
    } catch {
      setError("Failed to sign in with Google");
      setIsGoogleLoading(false);
    }
  };

  const handleFacebookSignIn = async () => {
    setIsFacebookLoading(true);
    setError(null);
    onAttempt?.();
    try {
      const callbackURL = oauthCallbackUrl();
      await signInWithFacebook({
        callbackURL,
        newUserCallbackURL: callbackURL,
        errorCallbackURL: localeHref(`/${locale}/login`),
      });
      // OAuth redirects automatically
    } catch {
      setError("Failed to sign in with Facebook");
      setIsFacebookLoading(false);
    }
  };

  return {
    locale,
    redirectTo,
    onSuccess,
    form,
    error,
    setError,
    isLoading,
    isGoogleLoading,
    isFacebookLoading,
    /** Any auth request in flight — every trigger disables on this. */
    busy: isLoading || isGoogleLoading || isFacebookLoading,
    onSubmit,
    handleGoogleSignIn,
    handleFacebookSignIn,
  };
}

type RegisterFormState = ReturnType<typeof useRegisterForm>;

/** Renders nothing when the admin has no provider enabled. */
export function RegisterOAuthButtons({
  state,
  oauthEnabled,
  dividerClassName,
}: {
  state: RegisterFormState;
  oauthEnabled: OAuthEnabled;
  /** Background of the surface the divider label sits on. */
  dividerClassName?: string;
}) {
  const t = useTranslations();

  if (!oauthEnabled.google && !oauthEnabled.facebook) return null;

  return (
    <>
      {oauthEnabled.google && (
        <Button
          type="button"
          variant="outline"
          className="w-full gap-2"
          onClick={state.handleGoogleSignIn}
          disabled={state.busy}
        >
          {state.isGoogleLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <GoogleIcon className="h-4 w-4" />
          )}
          {t("auth.continueWithGoogle")}
        </Button>
      )}
      {oauthEnabled.facebook && (
        <Button
          type="button"
          variant="outline"
          className="w-full gap-2 mt-2"
          onClick={state.handleFacebookSignIn}
          disabled={state.busy}
        >
          {state.isFacebookLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <FacebookIcon className="h-4 w-4" />
          )}
          {t("auth.continueWithFacebook")}
        </Button>
      )}
      <div className="relative my-4">
        <div className="absolute inset-0 flex items-center">
          <Separator />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span
            className={cn("px-2 text-muted-foreground", dividerClassName ?? "bg-card")}
          >
            {t("auth.orContinueWith")}
          </span>
        </div>
      </div>
    </>
  );
}

export function RegisterFields({
  state,
  smsOtpEnabled = true,
}: {
  state: RegisterFormState;
  smsOtpEnabled?: boolean;
}) {
  const t = useTranslations();
  const router = useRouter();
  const { isLoading } = state;

  const [fullName, setFullName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [phoneMethod, setPhoneMethod] = useState<"otp" | "password">(
    smsOtpEnabled ? "otp" : "password",
  );
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpSentTo, setOtpSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const trimmed = identifier.trim();
  const isEmail = trimmed.includes("@");
  const effectivePhoneMethod = smsOtpEnabled ? phoneMethod : "password";
  const showPasswordField = isEmail || effectivePhoneMethod === "password";

  const completeSignupRedirect = () => {
    state.onSuccess?.();
    router.push(state.redirectTo ?? `/${state.locale}/role-redirect`);
    router.refresh();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (fullName.trim().length < 2) {
      setLocalError("Name must be at least 2 characters.");
      return;
    }
    if (!trimmed) {
      setLocalError("Enter your mobile number or email.");
      return;
    }

    // Email sign-up via Better Auth
    if (isEmail) {
      if (password.length < 8) {
        setLocalError("Password must be at least 8 characters.");
        return;
      }
      await state.onSubmit({
        name: fullName.trim(),
        email: trimmed.toLowerCase(),
        password,
      });
      return;
    }

    // Phone + Password sign-up
    if (effectivePhoneMethod === "password") {
      if (password.length < 8) {
        setLocalError("Password must be at least 8 characters.");
        return;
      }
      setBusy(true);
      try {
        const res = await fetch("/api/auth/phone-register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: fullName.trim(),
            phone: trimmed,
            password,
          }),
        });
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.success) {
          throw new Error(json?.message || "Failed to create account");
        }
        completeSignupRedirect();
      } catch (err) {
        setLocalError(
          err instanceof Error ? err.message : "Failed to create account",
        );
      } finally {
        setBusy(false);
      }
      return;
    }

    // Phone + SMS OTP sign-up
    if (!otpSentTo) {
      setBusy(true);
      try {
        const res = await fetch("/api/auth/sms-otp/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone: trimmed, purpose: "register" }),
        });
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.success) {
          throw new Error(json?.message || "Failed to send OTP");
        }
        setOtpSentTo(json.data?.phone || trimmed);
        setOtpCode("");
      } catch (err) {
        setLocalError(
          err instanceof Error ? err.message : "Failed to send OTP",
        );
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!/^\d{6}$/.test(otpCode.trim())) {
      setLocalError("Enter the 6-digit OTP code.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/auth/sms-otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: otpSentTo,
          code: otpCode.trim(),
          name: fullName.trim(),
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "OTP verification failed");
      }
      completeSignupRedirect();
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : "OTP verification failed",
      );
    } finally {
      setBusy(false);
    }
  };

  const displayError = localError || state.error;
  const anyBusy = busy || isLoading;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {displayError ? (
        <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {displayError}
        </div>
      ) : null}

      <div className="space-y-2">
        <label
          htmlFor="register-full-name"
          className="text-sm font-medium leading-none"
        >
          {t("auth.fullName")}
        </label>
        <div className="relative">
          <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="register-full-name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="John Doe"
            className="pl-10"
            disabled={anyBusy}
          />
        </div>
      </div>

      <div className="space-y-2">
        <label
          htmlFor="register-identifier"
          className="text-sm font-medium leading-none"
        >
          Mobile Number or Email
        </label>
        <div className="relative">
          {isEmail ? (
            <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          ) : (
            <Smartphone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          )}
          <Input
            id="register-identifier"
            type="text"
            inputMode={isEmail ? "email" : "tel"}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={identifier}
            onChange={(e) => {
              setIdentifier(e.target.value);
              setLocalError(null);
            }}
            placeholder="017XXXXXXXX or name@example.com"
            className="pl-10"
            disabled={anyBusy || Boolean(otpSentTo)}
          />
        </div>
      </div>

      {showPasswordField ? (
        <div className="space-y-2">
          <label
            htmlFor="register-password"
            className="text-sm font-medium leading-none"
          >
            {t("auth.password")}
          </label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="register-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="pl-10 pr-10"
              disabled={anyBusy}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      ) : otpSentTo ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="register-otp-code" className="text-sm font-medium">
              6-digit OTP code
            </label>
            <button
              type="button"
              onClick={() => {
                setOtpSentTo(null);
                setOtpCode("");
                setLocalError(null);
              }}
              className="text-primary hover:underline"
            >
              Change number
            </button>
          </div>
          <Input
            id="register-otp-code"
            inputMode="numeric"
            maxLength={6}
            value={otpCode}
            onChange={(e) =>
              setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
            }
            placeholder="Enter 6-digit OTP"
            className="font-mono"
            disabled={anyBusy}
          />
        </div>
      ) : null}

      <Button type="submit" className="w-full" disabled={anyBusy}>
        {anyBusy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
        {showPasswordField
          ? t("auth.signUp")
          : otpSentTo
            ? "Verify & Create account"
            : "Send OTP"}
      </Button>

      {!isEmail && smsOtpEnabled ? (
        <div className="text-center">
          <button
            type="button"
            onClick={() => {
              setPhoneMethod((m) => (m === "otp" ? "password" : "otp"));
              setOtpSentTo(null);
              setOtpCode("");
              setLocalError(null);
            }}
            className="text-xs font-medium text-primary hover:underline"
          >
            {effectivePhoneMethod === "otp"
              ? "Sign up with password instead"
              : "Sign up with SMS OTP instead"}
          </button>
        </div>
      ) : null}
    </form>
  );
}

/** Terms + privacy line. Legally part of the form, so both hosts show it. */
export function RegisterTermsNotice() {
  const t = useTranslations();

  return (
    <p className="text-center text-sm text-muted-foreground">
      {t("auth.termsAgreement")}{" "}
      <Link href="/p/terms" className="text-primary hover:underline">
        {t("auth.termsOfService")}
      </Link>{" "}
      {t("auth.and")}{" "}
      <Link href="/p/privacy" className="text-primary hover:underline">
        {t("auth.privacyPolicy")}
      </Link>
    </p>
  );
}
