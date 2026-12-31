import { CartProvider } from "@/hooks/use-cart";
import { setRequestLocale } from "next-intl/server";
import { StoreThemeBodySync } from "@/components/store/store-theme-body-sync";
import { StoreChromeHeight } from "@/components/store/store-chrome-height";
import { PureMartHeader } from "@/components/pure-mart/pure-mart-header";
import { PureMartFooter } from "@/components/pure-mart/pure-mart-footer";
import { PureMartBottomNav } from "@/components/pure-mart/pure-mart-bottom-nav";
import { getStorefrontSettings } from "@/lib/storefront/storefront-settings";
import { compileTheme } from "@/lib/storefront/themes/compile";

// Canonical, hreflang and robots from the URL being served.
export { generateMetadata } from "@/lib/storefront/request-path-metadata";

interface LayoutProps {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}

export const dynamic = "force-dynamic";

/**
 * Sign-in, sign-up and the rest of the account flow wear the exact same
 * PureMartHeader, PureMartFooter, and PureMartBottomNav as (store)/layout.tsx
 * so every page across the site shares one consistent header & chrome.
 */
export default async function AuthLayout({ children, params }: LayoutProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const { theme, brand, cartOrderConfig } = await getStorefrontSettings();
  const themeSurface = compileTheme(theme.tokens, brand.colors);

  return (
    <CartProvider orderConfig={cartOrderConfig}>
      <StoreThemeBodySync
        themeId={theme.id}
        dataAttributes={themeSurface.attributes}
        vars={themeSurface.vars}
      />
      <div
        className="store-surface min-h-screen flex flex-col bg-background"
        data-store-theme={theme.id}
        {...themeSurface.attributes}
        style={
          {
            ...themeSurface.vars,
            "--pm-primary":
              brand.colors.primary ||
              themeSurface.vars["--store-l-primary"] ||
              "#163D32",
            "--pm-secondary":
              brand.colors.secondary ||
              themeSurface.vars["--store-l-secondary"] ||
              "#A5B89A",
            "--pm-bg": themeSurface.vars["--store-l-background"] || "#FFFFFF",
            "--pm-accent":
              brand.colors.accent ||
              themeSurface.vars["--store-l-accent"] ||
              "#D8C8A8",
            "--pm-text":
              themeSurface.vars["--store-l-text"] &&
              themeSurface.vars["--store-l-text"] !== "#212b36"
                ? themeSurface.vars["--store-l-text"]
                : "#282923",
            "--pm-surface":
              themeSurface.vars["--store-l-surface"] || "#FFFFFF",
            "--pm-text-muted":
              themeSurface.vars["--store-l-text-muted"] || "#64675D",
            "--pm-border": themeSurface.vars["--store-l-border"] || "#E2DDD2",
            "--pm-on-primary":
              themeSurface.vars["--store-l-on-primary"] || "#FFFFFF",
            "--pm-on-secondary":
              themeSurface.vars["--store-l-on-secondary"] || "#282923",
            "--pm-sale": themeSurface.vars["--store-l-sale"] || "#B83A2D",
            "--pm-rating": themeSurface.vars["--store-l-rating"] || "#C69B3A",
          } as React.CSSProperties
        }
      >
        {theme.customCss ? (
          <style
            data-store-custom-css=""
            dangerouslySetInnerHTML={{ __html: theme.customCss }}
          />
        ) : null}
        <div data-store-chrome="header" className="contents">
          <PureMartHeader />
        </div>
        <StoreChromeHeight />
        <main className="flex min-h-[calc(100svh-4rem)] items-center justify-center bg-[var(--pm-bg)] p-4 text-[var(--pm-text)] md:min-h-[calc(100svh-7.25rem)]">
          <div className="auth-stage w-full max-w-5xl [&>*:not(.auth-wide)]:mx-auto [&>*:not(.auth-wide)]:max-w-md">
            {children}
          </div>
        </main>
        <div data-store-chrome="footer">
          <PureMartFooter />
        </div>
        <div aria-hidden="true" className="h-[55px] md:hidden" />
        <PureMartBottomNav />
      </div>
    </CartProvider>
  );
}
