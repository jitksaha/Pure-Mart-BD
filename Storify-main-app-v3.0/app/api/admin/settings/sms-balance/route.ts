import { getSettings } from "@/models";
import { withApi } from "@/lib/api/handler";
import { successResponse } from "@/lib/api/response";
import { ValidationError } from "@/lib/api/errors";
import { resolveAlphaSmsConfig } from "@/lib/settings/credentials";
import { getAlphaSmsBalance } from "@/lib/sms/alpha-sms";

export const GET = withApi(
  {
    auth: "admin",
    rateLimit: { action: "admin:settings:sms-balance", preset: "moderate" },
  },
  async () => {
    const settings = await getSettings();
    const config = resolveAlphaSmsConfig(settings);
    if (!config) {
      throw new ValidationError(
        "Enable SMS and save your Alpha SMS API Key first.",
      );
    }
    const result = await getAlphaSmsBalance(config.apiKey);
    return successResponse(result);
  },
);
