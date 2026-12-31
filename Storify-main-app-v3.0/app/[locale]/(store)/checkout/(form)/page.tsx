import { Suspense } from "react";
import { CheckoutSkeleton } from "@/components/checkout/checkout-skeleton";
import { PureMartCheckoutView } from "@/components/pure-mart/pure-mart-checkout-view";

export default async function CheckoutPage() {
  return (
    <Suspense fallback={<CheckoutSkeleton />}>
      <PureMartCheckoutView />
    </Suspense>
  );
}
