import { successResponse, notFoundResponse } from "@/lib/api/response";
import { RateLimitError, ValidationError } from "@/lib/api/errors";
import { resolveClientIp } from "@/lib/api/client-ip";
import {
  SHOPPING_ADDRESS_ALLOWANCE,
  rateLimitByIP,
} from "@/lib/api/rate-limit-middleware";
import { rateLimitMessage } from "@/lib/api/rate-limit-message";
import { withApi } from "@/lib/api/handler";
import { validateOptionalBody } from "@/lib/api/validate";
import { TrackOrderBodySchema } from "@/lib/validations";
import {
  buildGuestTrackingView,
  lookUpGuestOrder,
  lookUpUnifiedOrder,
} from "@/lib/orders/guest-order-tracking";

export const POST = withApi(
  {},
  async ({ request }) => {
    await rateLimitByIP(request, "strict", SHOPPING_ADDRESS_ALLOWANCE);

    const body = await validateOptionalBody(request, TrackOrderBodySchema);
    const ip = resolveClientIp(request.headers) ?? undefined;
    const unifiedQuery = (body.query || "").trim();

    const lookup =
      unifiedQuery && !(body.orderNumber && body.identifier)
        ? await lookUpUnifiedOrder({ query: unifiedQuery, ip })
        : await lookUpGuestOrder({
            orderNumber: body.orderNumber || body.orderId || "",
            contact: body.identifier || "",
            ip,
          });

    switch (lookup.kind) {
      case "rate_limited":
        throw new RateLimitError(
          await rateLimitMessage(request, lookup.retryAfter),
          lookup.retryAfter,
        );
      case "incomplete":
        throw new ValidationError(
          "Please enter an order number, phone number, or email",
        );
      case "not_found":
        return notFoundResponse("Order");
      case "found":
        return successResponse(await buildGuestTrackingView(lookup.order));
    }
  },
);
