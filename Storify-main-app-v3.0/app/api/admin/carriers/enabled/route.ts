import { withApi } from "@/lib/api/handler";
import { successResponse } from "@/lib/api/response";
import { getSettings } from "@/models/settings.model";
import { enabledCarrierProviders } from "@/lib/shipping/carriers/credentials";
import { CARRIER_PROVIDER_LABELS } from "@/lib/shipping/carrier-config";

export const GET = withApi(
  {
    auth: "admin",
    rateLimit: { action: "admin:carriers:enabled", preset: "lenient" },
  },
  async () => {
    const settings = await getSettings();
    const providers = await enabledCarrierProviders(settings);
    return successResponse({
      providers: providers.map((id) => ({
        id,
        label: CARRIER_PROVIDER_LABELS[id] || id,
      })),
    });
  },
);
