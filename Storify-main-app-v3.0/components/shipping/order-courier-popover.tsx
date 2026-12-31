"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Loader2,
  RefreshCw,
  Send,
  Truck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { toast } from "@/components/ui/toast-notification";
import { cn } from "@/lib/utils";

export interface EnabledCarrierOption {
  id: string;
  label: string;
}

interface ShipmentTrackingEvent {
  at?: string;
  status?: string;
  providerStatus?: string;
  description?: string;
}

interface OrderShipmentSummary {
  _id: string;
  provider?: string;
  carrierName?: string;
  serviceName?: string;
  status: string;
  trackingNumber?: string;
  trackingUrl?: string;
  events?: ShipmentTrackingEvent[];
  updatedAt?: string;
}

const FALLBACK_CARRIERS: EnabledCarrierOption[] = [
  { id: "steadfast", label: "Steadfast Courier" },
];

export function CourierSelect({
  options,
  value,
  onChange,
  disabled = false,
}: {
  options: EnabledCarrierOption[];
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.id === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (!open) {
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % options.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + options.length) % options.length);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      const opt = options[activeIndex];
      if (opt) {
        onChange(opt.id);
        setOpen(false);
      }
    }
  };

  return (
    <div ref={rootRef} className="relative w-full">
      <button
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        className={cn(
          "flex h-9 w-full items-center justify-between gap-2 rounded-lg bg-background px-3 text-sm ring-1 ring-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50",
        )}
      >
        <span className="flex min-w-0 items-center gap-1.5 truncate">
          <span className="font-normal text-muted-foreground">Courier:</span>
          <span className="truncate font-semibold text-foreground">
            {selected?.label || "Select courier"}
          </span>
        </span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-150 motion-reduce:transition-none",
            open && "rotate-180",
          )}
        />
      </button>

      {open ? (
        <div
          role="listbox"
          className="absolute left-0 right-0 z-50 mt-1.5 flex flex-col gap-1 rounded-xl bg-white p-1 text-slate-900 shadow-[0_0_0_1px_rgba(15,23,42,0.08),0_10px_25px_-5px_rgba(15,23,42,0.12)] dark:bg-slate-900 dark:text-slate-100 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.12),0_10px_25px_-5px_rgba(0,0,0,0.45)]"
        >
          {options.map((opt, idx) => {
            const isSelected = opt.id === selected?.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => {
                  onChange(opt.id);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-lg px-3 py-1 text-left text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800",
                  idx === activeIndex && "bg-slate-100 dark:bg-slate-800",
                )}
              >
                <span className="truncate">{opt.label}</span>
                <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                  {isSelected ? (
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#4f5b76] text-white">
                      <Check className="h-2.5 w-2.5 stroke-[2.5]" />
                    </span>
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function formatShipmentStatusLabel(shipment: OrderShipmentSummary | null): {
  label: string;
  tone: string;
  detail?: string;
} {
  if (!shipment) {
    return {
      label: "Not sent to courier",
      tone: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
    };
  }
  const latestEvent = shipment.events?.[0];
  const raw = latestEvent?.providerStatus || shipment.status || "pending";
  const formatted = raw.replace(/_/g, " ");
  const lower = raw.toLowerCase();

  if (lower.includes("deliver")) {
    return {
      label: formatted,
      tone: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
      detail: latestEvent?.description,
    };
  }
  if (lower.includes("cancel") || lower.includes("fail") || lower.includes("return")) {
    return {
      label: formatted,
      tone: "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300",
      detail: latestEvent?.description,
    };
  }
  if (lower.includes("transit") || lower.includes("ship") || lower.includes("hold")) {
    return {
      label: formatted,
      tone: "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300",
      detail: latestEvent?.description,
    };
  }
  return {
    label: formatted,
    tone: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
    detail: latestEvent?.description,
  };
}

export async function dispatchOrderToCourier(
  orderId: string,
  provider: string,
): Promise<{
  shipmentId: string;
  trackingNumber?: string;
  trackingUrl?: string;
  status: string;
}> {
  const ratesRes = await fetch(`/api/admin/orders/${orderId}/shipments/rates`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ provider }),
  });
  const ratesJson = await ratesRes.json().catch(() => null);
  if (!ratesRes.ok || !ratesJson?.success) {
    throw new Error(
      ratesJson?.error ||
        ratesJson?.message ||
        "Failed to prepare courier consignment",
    );
  }

  const shipmentId = ratesJson.data?.shipmentId;
  const quotes = Array.isArray(ratesJson.data?.quotes)
    ? ratesJson.data.quotes
    : [];
  const matchingQuote =
    quotes.find((q: { provider?: string }) => q.provider === provider) ??
    quotes[0];

  if (!shipmentId || !matchingQuote?.rateId) {
    throw new Error(
      `No active courier rate available for ${provider}. Check Settings → Shipping → Carriers & Labels.`,
    );
  }

  const buyRes = await fetch(
    `/api/admin/orders/${orderId}/shipments/${shipmentId}/purchase`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rateId: matchingQuote.rateId }),
    },
  );
  const buyJson = await buyRes.json().catch(() => null);
  if (!buyRes.ok || !buyJson?.success) {
    throw new Error(
      buyJson?.error ||
        buyJson?.message ||
        "Failed to create courier consignment",
    );
  }

  const label = buyJson.data?.label;
  return {
    shipmentId,
    trackingNumber: label?.trackingNumber,
    trackingUrl: label?.trackingUrl,
    status: buyJson.data?.shipment?.status || "label_ready",
  };
}

export function OrderCourierPopover({
  orderId,
  orderNumber,
  orderStatus,
  initialTrackingNumber,
  initialTrackingUrl,
  initialCarrier,
  carriers,
  onUpdated,
}: {
  orderId: string;
  orderNumber: string;
  orderStatus: string;
  initialTrackingNumber?: string;
  initialTrackingUrl?: string;
  initialCarrier?: string;
  carriers: EnabledCarrierOption[];
  onUpdated: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shipment, setShipment] = useState<OrderShipmentSummary | null>(null);

  const availableCarriers =
    carriers.length > 0 ? carriers : FALLBACK_CARRIERS;
  const [selectedProvider, setSelectedProvider] = useState<string>(
    availableCarriers[0]?.id || "steadfast",
  );

  useEffect(() => {
    if (
      availableCarriers.length > 0 &&
      !availableCarriers.some((c) => c.id === selectedProvider)
    ) {
      setSelectedProvider(availableCarriers[0].id);
    }
  }, [availableCarriers, selectedProvider]);

  const loadShipments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/shipments`, {
        cache: "no-store",
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        const list = (json.data?.shipments || []) as OrderShipmentSummary[];
        const active =
          list.find((s) => s.status !== "cancelled" && s.trackingNumber) ??
          list.find((s) => s.status !== "cancelled") ??
          list[0] ??
          null;
        setShipment(active);
        if (active?.provider) {
          setSelectedProvider(active.provider);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    if (open) {
      void loadShipments();
    }
  }, [open, loadShipments]);

  const handleSendToCourier = async () => {
    setSubmitting(true);
    try {
      const result = await dispatchOrderToCourier(orderId, selectedProvider);
      toast.success(
        `Order #${orderNumber} sent to courier${result.trackingNumber ? ` (${result.trackingNumber})` : ""}`,
      );
      await loadShipments();
      onUpdated();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to send order to courier",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRefreshTracking = async () => {
    if (!shipment?._id) return;
    setRefreshing(true);
    try {
      const res = await fetch(
        `/api/admin/orders/${orderId}/shipments/${shipment._id}/refresh-tracking`,
        { method: "POST" },
      );
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        throw new Error(
          json?.error || json?.message || "Failed to refresh tracking status",
        );
      }
      await loadShipments();
      onUpdated();
      toast.success("Live courier status updated");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to refresh tracking",
      );
    } finally {
      setRefreshing(false);
    }
  };

  const trackingNumber = shipment?.trackingNumber || initialTrackingNumber;
  const trackingUrl =
    shipment?.trackingUrl ||
    initialTrackingUrl ||
    (trackingNumber &&
    (shipment?.provider === "steadfast" ||
      initialCarrier?.toLowerCase().includes("steadfast"))
      ? `https://steadfast.com.bd/t/${encodeURIComponent(trackingNumber)}`
      : undefined);

  const statusInfo = formatShipmentStatusLabel(shipment);
  const hasConsignment = Boolean(trackingNumber);

  const handleCopyTracking = async () => {
    if (!trackingNumber) return;
    try {
      await navigator.clipboard.writeText(trackingNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Failed to copy tracking code");
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          onClick={(e) => e.stopPropagation()}
          title={
            hasConsignment
              ? `Courier: ${shipment?.carrierName || initialCarrier || "Connected"} (${trackingNumber})`
              : "Send to Courier"
          }
          aria-label="Courier status and dispatch"
          className={cn(
            "relative inline-flex h-7 w-7 items-center justify-center rounded-md border transition-transform duration-150 active:scale-95",
            hasConsignment
              ? "border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
              : "border-border bg-background text-muted-foreground hover:bg-accent hover:text-foreground",
          )}
        >
          <Truck className="h-3.5 w-3.5" />
          {hasConsignment ? (
            <span
              aria-hidden="true"
              className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-background"
            />
          ) : null}
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={6}
        onClick={(e) => e.stopPropagation()}
        className="w-[310px] rounded-xl p-3.5 shadow-lg"
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-foreground">
                Courier dispatch
              </p>
              <p className="text-xs text-muted-foreground">
                Order #{orderNumber}
              </p>
            </div>
            {hasConsignment ? (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={handleRefreshTracking}
                disabled={refreshing || loading}
                title="Refresh live status"
              >
                <RefreshCw
                  className={cn("h-3.5 w-3.5", refreshing && "animate-spin")}
                />
              </Button>
            ) : null}
          </div>

          <CourierSelect
            options={availableCarriers}
            value={selectedProvider}
            onChange={setSelectedProvider}
            disabled={hasConsignment || submitting}
          />

          <div className="rounded-lg bg-muted/50 px-3 py-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                Live status
              </span>
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
              ) : (
                <span
                  className={cn(
                    "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium capitalize",
                    statusInfo.tone,
                  )}
                >
                  {statusInfo.label}
                </span>
              )}
            </div>
            {statusInfo.detail ? (
              <p className="mt-1 text-xs text-muted-foreground">
                {statusInfo.detail}
              </p>
            ) : null}
          </div>

          {!hasConsignment ? (
            <Button
              type="button"
              size="sm"
              className="w-full"
              disabled={
                submitting ||
                loading ||
                orderStatus === "cancelled" ||
                carriers.length === 0
              }
              onClick={handleSendToCourier}
            >
              {submitting ? (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="mr-1.5 h-3.5 w-3.5" />
              )}
              {carriers.length === 0
                ? "Connect a carrier in Settings"
                : submitting
                  ? "Sending to courier..."
                  : "Send to Courier"}
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="w-full"
              disabled={refreshing || loading}
              onClick={handleRefreshTracking}
            >
              {refreshing ? (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
              )}
              Refresh live status
            </Button>
          )}

          {trackingNumber ? (
            <div className="flex items-center justify-between gap-2 rounded-lg border bg-background px-2.5 py-2 text-xs">
              <div className="min-w-0">
                <p className="text-[11px] text-muted-foreground">
                  Tracking link
                </p>
                {trackingUrl ? (
                  <a
                    href={trackingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex max-w-[205px] items-center gap-1 truncate font-medium text-primary hover:underline"
                  >
                    <span className="truncate">{trackingNumber}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                ) : (
                  <span className="font-mono font-medium">{trackingNumber}</span>
                )}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7 shrink-0"
                onClick={handleCopyTracking}
                title="Copy tracking code"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </Button>
            </div>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function BulkSendToCourierDialog({
  open,
  onOpenChange,
  orders,
  carriers,
  onComplete,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orders: Array<{ _id: string; orderNumber: string; status: string }>;
  carriers: EnabledCarrierOption[];
  onComplete: () => void;
}) {
  const availableCarriers =
    carriers.length > 0 ? carriers : FALLBACK_CARRIERS;
  const [provider, setProvider] = useState<string>(
    availableCarriers[0]?.id || "steadfast",
  );
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (
      availableCarriers.length > 0 &&
      !availableCarriers.some((c) => c.id === provider)
    ) {
      setProvider(availableCarriers[0].id);
    }
  }, [availableCarriers, provider]);

  const eligibleOrders = orders.filter(
    (o) => o.status !== "cancelled" && o.status !== "delivered",
  );

  const handleBulkSend = async () => {
    if (eligibleOrders.length === 0) return;
    setSubmitting(true);
    let successCount = 0;
    let failCount = 0;
    let firstError = "";

    for (const order of eligibleOrders) {
      try {
        await dispatchOrderToCourier(order._id, provider);
        successCount += 1;
      } catch (err) {
        failCount += 1;
        if (!firstError && err instanceof Error) {
          firstError = err.message;
        }
      }
    }

    setSubmitting(false);
    if (successCount > 0) {
      toast.success(
        `${successCount} order${successCount === 1 ? "" : "s"} sent to courier`,
      );
      onComplete();
    }
    if (failCount > 0) {
      toast.error(
        `${failCount} order${failCount === 1 ? "" : "s"} failed${firstError ? `: ${firstError}` : ""}`,
      );
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-semibold">
            <Truck className="h-4 w-4" />
            Send selected orders to courier
          </DialogTitle>
          <DialogDescription className="text-sm">
            {eligibleOrders.length} of {orders.length} selected order
            {orders.length === 1 ? "" : "s"} ready for courier consignment.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          <CourierSelect
            options={availableCarriers}
            value={provider}
            onChange={setProvider}
            disabled={submitting}
          />
          {carriers.length === 0 ? (
            <p className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
              No active courier connected yet. Enable Steadfast Courier in
              Settings → Shipping → Carriers &amp; Labels first.
            </p>
          ) : null}
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={
              submitting ||
              eligibleOrders.length === 0 ||
              carriers.length === 0
            }
            onClick={handleBulkSend}
          >
            {submitting ? (
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
            ) : (
              <Send className="mr-1.5 h-4 w-4" />
            )}
            {submitting
              ? "Dispatching..."
              : `Send ${eligibleOrders.length} order${eligibleOrders.length === 1 ? "" : "s"}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
