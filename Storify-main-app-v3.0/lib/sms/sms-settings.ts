import { ValidationError } from "@/lib/api/errors";
import { isKnownCountryCode } from "@/lib/intl/country-availability";
import { isPlainObject } from "@/lib/utils";
import {
  isMessagingServiceSid,
  isTwilioAccountSid,
  isValidSmsSender,
  normalizeSmsSender,
} from "@/lib/sms/sms-format";

/**
 * Shape checks for the SMS section. Whether the result can actually send
 * (credentials from here or `.env`, and a sender) is checked after the merge,
 * where the stored secrets are visible.
 *
 * `accountSid` and `authToken` are credentials: "" means keep the stored value
 * and null means clear it, so those two markers pass through untouched.
 */
export function validateSmsSettings(data: Record<string, unknown>) {
  if (data.enabled !== undefined && typeof data.enabled !== "boolean") {
    throw new ValidationError("SMS enabled must be true or false");
  }
  if (data.otpEnabled !== undefined && typeof data.otpEnabled !== "boolean") {
    throw new ValidationError("SMS OTP enabled must be true or false");
  }
  if (data.allowLongSms !== undefined && typeof data.allowLongSms !== "boolean") {
    throw new ValidationError("Allow long SMS must be true or false");
  }
  if (
    data.provider !== undefined &&
    data.provider !== "alpha_sms" &&
    data.provider !== "amar_sms" &&
    data.provider !== "twilio"
  ) {
    throw new ValidationError(
      "SMS provider must be alpha_sms, amar_sms, or twilio",
    );
  }
  if (data.alphaSms !== undefined) {
    if (!isPlainObject(data.alphaSms)) {
      throw new ValidationError("Alpha SMS settings are invalid");
    }
    if (typeof data.alphaSms.apiKey === "string") {
      data.alphaSms.apiKey = data.alphaSms.apiKey.trim();
    }
    if (typeof data.alphaSms.senderId === "string") {
      data.alphaSms.senderId = data.alphaSms.senderId.trim();
    }
  }
  if (data.amarSms !== undefined) {
    if (!isPlainObject(data.amarSms)) {
      throw new ValidationError("AmarSMS settings are invalid");
    }
    if (typeof data.amarSms.apiToken === "string") {
      data.amarSms.apiToken = data.amarSms.apiToken.trim();
    }
    if (typeof data.amarSms.sid === "string") {
      const sid = data.amarSms.sid.trim();
      if (sid.length > 50) {
        throw new ValidationError("AmarSMS Sender ID (SID) must be 50 characters or less");
      }
      data.amarSms.sid = sid;
    }
  }
  if (data.templates !== undefined && !isPlainObject(data.templates)) {
    throw new ValidationError("SMS templates must be an object");
  }
  if (data.includeLinks !== undefined && typeof data.includeLinks !== "boolean") {
    throw new ValidationError("Include links must be true or false");
  }
  if (
    data.logRetentionDays !== undefined &&
    ![7, 30, 90].includes(Number(data.logRetentionDays))
  ) {
    throw new ValidationError("SMS log retention must be 7, 30 or 90 days");
  }
  if (data.logRetentionDays !== undefined) {
    data.logRetentionDays = Number(data.logRetentionDays);
  }

  if (data.defaultCountry !== undefined && data.defaultCountry !== null) {
    const code =
      typeof data.defaultCountry === "string"
        ? data.defaultCountry.trim().toUpperCase()
        : "";
    if (code && !isKnownCountryCode(code)) {
      throw new ValidationError("Default SMS country is not a known country");
    }
    data.defaultCountry = code;
  }

  if (data.twilio === undefined) return;
  if (!isPlainObject(data.twilio)) {
    throw new ValidationError("Twilio settings are invalid");
  }
  const twilio = data.twilio;

  if (typeof twilio.accountSid === "string" && twilio.accountSid.trim()) {
    const accountSid = twilio.accountSid.trim();
    if (!isTwilioAccountSid(accountSid)) {
      throw new ValidationError(
        "The Twilio Account SID starts with AC followed by 32 characters",
      );
    }
    twilio.accountSid = accountSid;
  }
  if (typeof twilio.authToken === "string" && twilio.authToken !== "") {
    const authToken = twilio.authToken.trim();
    if (!authToken || /\s/.test(authToken) || authToken.length > 128) {
      throw new ValidationError("The Twilio Auth Token is invalid");
    }
    twilio.authToken = authToken;
  }
  if (twilio.messagingServiceSid !== undefined && twilio.messagingServiceSid !== null) {
    const sid =
      typeof twilio.messagingServiceSid === "string"
        ? twilio.messagingServiceSid.trim()
        : "";
    if (sid && !isMessagingServiceSid(sid)) {
      throw new ValidationError(
        "The Messaging Service SID starts with MG followed by 32 characters",
      );
    }
    twilio.messagingServiceSid = sid;
  }
  if (twilio.fromNumber !== undefined && twilio.fromNumber !== null) {
    const from =
      typeof twilio.fromNumber === "string" ? normalizeSmsSender(twilio.fromNumber) : "";
    if (from && !isValidSmsSender(from)) {
      throw new ValidationError(
        "The sender must be a number with its country code (+15551234567) or a sender ID of up to 11 letters and digits",
      );
    }
    twilio.fromNumber = from;
  }
}
