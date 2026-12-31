"use client";

import { useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, Lock, Mail, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getSession, signIn } from "@/lib/auth/auth-client";
import { sanitizeReturnPath } from "@/lib/auth/return-path";

export default function AdminConsoleLoginPage() {
  const params = useParams();
  const locale = (params.locale as string) || "en";
  const searchParams = useSearchParams();
  const redirectTarget =
    sanitizeReturnPath(
      searchParams.get("redirect") || searchParams.get("callbackUrl"),
    ) || `/${locale}/admin/dashboard`;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError("Enter your administrator or staff email and password.");
      return;
    }

    setBusy(true);
    try {
      const result = await signIn.email({
        email: email.trim().toLowerCase(),
        password,
      });

      if (result.error) {
        setError(result.error.message || "Invalid email or password.");
        return;
      }

      const session = await getSession();
      const user = session.data?.user as
        | { role?: string; roles?: string[] }
        | undefined;
      const role = user?.role;
      const roles = user?.roles || [];

      if (role === "admin" || roles.includes("admin")) {
        window.location.href = redirectTarget;
        return;
      }
      if (
        role === "staff" ||
        role === "seller" ||
        roles.includes("staff") ||
        roles.includes("seller")
      ) {
        window.location.href = `/${locale}/staff/dashboard`;
        return;
      }

      setError("Only administrators and staff can access this console.");
    } catch {
      setError("Sign in failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="mx-auto w-full max-w-md shadow-lg">
      <CardHeader className="space-y-2 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <CardTitle className="text-2xl font-semibold">
          Admin &amp; Staff Console
        </CardTitle>
        <CardDescription>
          Authorized personnel only. Sign in with your admin or staff account.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error ? (
            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </div>
          ) : null}

          <div className="space-y-2">
            <label
              htmlFor="admin-email"
              className="text-sm font-medium leading-none"
            >
              Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="admin-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@puremartbd.com"
                className="pl-10"
                disabled={busy}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="admin-password"
              className="text-sm font-medium leading-none"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="pl-10 pr-10"
                disabled={busy}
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

          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Sign in to Console
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
