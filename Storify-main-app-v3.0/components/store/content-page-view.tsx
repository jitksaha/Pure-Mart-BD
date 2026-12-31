import { type Locale } from "@/config/i18n.config";
import { sanitizeHtml } from "@/lib/sanitize";
import { StoreBreadcrumb } from "@/components/store/store-breadcrumb";

interface ContentPageViewProps {
  locale: string;
  /** The language served without a URL prefix — see `StoreBreadcrumb`. */
  storeDefault: Locale;
  title: string;
  content: string;
}

/**
 * Shared shell for every admin-authored content page (privacy, terms, cookies,
 * accessibility, custom pages). The breadcrumb lives here rather than in the
 * five routes so those pages stay one call each and cannot drift apart.
 */
export function ContentPageView({
  locale,
  storeDefault,
  title,
  content,
}: ContentPageViewProps) {
  return (
    <section className="py-10 md:py-14">
      <div className="container mx-auto max-w-4xl px-4">
        {/* The title is the crumb: these pages are named by the merchant, so
            there is no fixed label to translate. */}
        <StoreBreadcrumb
              locale={locale}
              storeDefault={storeDefault}
              items={[{ label: title }]} />

        <article className="rounded-2xl border border-border/70 bg-card/95 p-6 shadow-xs md:p-10">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
            {title}
          </h1>
          <div
            className="rich-text-content article-body mt-6 max-w-none text-[15px] leading-7 text-muted-foreground [&_h2]:mt-8 [&_h2]:mb-3 [&_h2]:border-b [&_h2]:border-border/50 [&_h2]:pb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-foreground [&_h3]:mt-5 [&_h3]:mb-2 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-foreground [&_p]:mb-4 [&_p]:leading-7 [&_ul]:my-3 [&_ul]:space-y-1.5 [&_ol]:my-3 [&_ol]:space-y-1.5 [&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2"
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(content) }}
          />
        </article>
      </div>
    </section>
  );
}
