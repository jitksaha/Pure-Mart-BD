import { redirect } from "next/navigation";

interface PageProps {
  params: Promise<{ locale: string }>;
}

/**
 * Redirect /cart straight to /checkout (no separate cart page, matching Ghorer Bazar).
 */
export default async function CartPage({ params }: PageProps) {
  const { locale } = await params;
  redirect(`/${locale}/checkout`);
}
