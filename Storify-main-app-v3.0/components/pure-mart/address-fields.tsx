"use client";

import { useMemo } from "react";
import { Mail, MapPin, Phone, User } from "lucide-react";
import { BD_DISTRICTS, getThanasForDistrict } from "@/lib/bd-locations";
import { SearchableSelect } from "./searchable-select";

export interface AddressFormValues {
  fullName: string;
  phone: string;
  email: string;
  street: string;
  district: string;
  thana: string;
}

interface AddressFieldsProps {
  value: AddressFormValues;
  onChange: (next: AddressFormValues) => void;
  ariaLabelPrefix?: string;
}

export function AddressFields({
  value,
  onChange,
  ariaLabelPrefix = "Shipping",
}: AddressFieldsProps) {
  const thanaOptions = useMemo(
    () => getThanasForDistrict(value.district),
    [value.district]
  );

  const fullAddressPreview = useMemo(
    () =>
      [value.street.trim(), value.thana.trim(), value.district.trim()]
        .filter(Boolean)
        .join(", "),
    [value.street, value.thana, value.district]
  );

  const formattedPhone = value.phone.trim()
    ? `+88${value.phone.trim().replace(/^88/, "")}`
    : "";

  const handleDistrictChange = (nextDistrict: string) => {
    const validThanas = getThanasForDistrict(nextDistrict);
    const nextThana =
      value.thana && !validThanas.includes(value.thana) ? "" : value.thana;
    onChange({ ...value, district: nextDistrict, thana: nextThana });
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <input
          type="text"
          required
          value={value.fullName}
          onChange={(e) => onChange({ ...value, fullName: e.target.value })}
          placeholder="Your Full Name *"
          aria-label={`${ariaLabelPrefix} Full Name`}
          className="h-[44px] w-full rounded-[6px] border border-[var(--pm-border)] bg-[var(--pm-surface)] px-3.5 text-[14px] text-[var(--pm-text)] placeholder:text-[var(--pm-text-muted)] focus:border-[var(--pm-primary)] focus:outline-none"
        />
        <div className="flex h-[44px] overflow-hidden rounded-[6px] border border-[var(--pm-border)] focus-within:border-[var(--pm-primary)]">
          <span className="flex items-center border-r border-[var(--pm-border)] bg-[var(--pm-bg)] px-3 text-[13px] font-semibold text-[var(--pm-text)]">
            88
          </span>
          <input
            type="tel"
            required
            value={value.phone}
            onChange={(e) => onChange({ ...value, phone: e.target.value })}
            placeholder="017********"
            aria-label={`${ariaLabelPrefix} Phone Number`}
            className="h-full w-full bg-[var(--pm-surface)] px-3 text-[14px] text-[var(--pm-text)] placeholder:text-[var(--pm-text-muted)] focus:outline-none"
          />
        </div>
      </div>

      <input
        type="email"
        value={value.email}
        onChange={(e) => onChange({ ...value, email: e.target.value })}
        placeholder="example@gmail.com (Optional)"
        aria-label={`${ariaLabelPrefix} Email`}
        className="h-[44px] w-full rounded-[6px] border border-[var(--pm-border)] bg-[var(--pm-surface)] px-3.5 text-[14px] text-[var(--pm-text)] placeholder:text-[var(--pm-text-muted)] focus:border-[var(--pm-primary)] focus:outline-none"
      />

      <input
        type="text"
        required
        value={value.street}
        onChange={(e) => onChange({ ...value, street: e.target.value })}
        placeholder="ex: House no. / building / street / area *"
        aria-label={`${ariaLabelPrefix} Street Address`}
        className="h-[44px] w-full rounded-[6px] border border-[var(--pm-border)] bg-[var(--pm-surface)] px-3.5 text-[14px] text-[var(--pm-text)] placeholder:text-[var(--pm-text-muted)] focus:border-[var(--pm-primary)] focus:outline-none"
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <SearchableSelect
          options={BD_DISTRICTS}
          value={value.district}
          onChange={handleDistrictChange}
          placeholder="Select District"
          searchPlaceholder="Search district..."
          ariaLabel={`${ariaLabelPrefix} District`}
        />

        <SearchableSelect
          options={thanaOptions}
          value={value.thana}
          onChange={(nextThana) => onChange({ ...value, thana: nextThana })}
          placeholder="Select Thana (Optional)"
          searchPlaceholder="Search thana..."
          ariaLabel={`${ariaLabelPrefix} Thana (Optional)`}
          allowClear
        />
      </div>

      {/* Live Quick Overview Card at bottom (hidden until user enters input) */}
      {value.fullName.trim() ||
      value.phone.trim() ||
      value.email.trim() ||
      value.street.trim() ||
      value.thana.trim() ? (
        <div
          aria-live="polite"
          className="rounded-[8px] border border-[var(--pm-address-ring)] bg-[var(--pm-address-bg)] p-4"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--pm-address-label)]">
            Quick Overview
          </p>
          <div className="mt-2.5 grid grid-cols-1 gap-2 text-[13px] sm:grid-cols-2">
            {value.fullName.trim() ? (
              <div className="flex items-center gap-2 text-[var(--pm-text)]">
                <User className="h-3.5 w-3.5 shrink-0 text-[var(--pm-primary)]" />
                <span className="truncate font-medium">
                  {value.fullName.trim()}
                </span>
              </div>
            ) : null}
            {formattedPhone ? (
              <div className="flex items-center gap-2 text-[var(--pm-text)]">
                <Phone className="h-3.5 w-3.5 shrink-0 text-[var(--pm-primary)]" />
                <span className="truncate font-medium">{formattedPhone}</span>
              </div>
            ) : null}
            {value.email.trim() ? (
              <div className="flex items-center gap-2 text-[var(--pm-text)] sm:col-span-2">
                <Mail className="h-3.5 w-3.5 shrink-0 text-[var(--pm-primary)]" />
                <span className="truncate font-medium">
                  {value.email.trim()}
                </span>
              </div>
            ) : null}
            {fullAddressPreview ? (
              <div className="flex items-start gap-2 text-[var(--pm-text)] sm:col-span-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--pm-primary)]" />
                <span className="font-medium leading-snug">
                  {fullAddressPreview}
                </span>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
