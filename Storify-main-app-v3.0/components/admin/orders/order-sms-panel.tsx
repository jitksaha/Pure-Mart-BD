"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  Send,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/toast-notification";
import { cn } from "@/lib/utils";
import {
  DEFAULT_SMS_CHAR_LIMIT,
  SMS_TEMPLATE_META,
} from "@/lib/sms/sms-templates";

type OrderEventKey =
  | "orderPlaced"
  | "orderProcessing"
  | "orderShipped"
  | "orderDelivered"
  | "orderCancelled";

const ORDER_SMS_EVENTS: OrderEventKey[] = [
  "orderPlaced",
  "orderProcessing",
  "orderShipped",
  "orderDelivered",
  "orderCancelled",
];

interface SmsHistoryRow {
  _id: string;
  to: string;
  body: string;
  category: string;
  status: string;
  provider?: string;
  lastError?: string;
  createdAt: string;
  sentAt?: string;
}

interface OrderSmsData {
  orderNumber: string;
  phone: string;
  smsEnabled: boolean;
  smsConfigured: boolean;
  allowLongSms?: boolean;
  charLimit?: number;
  templates: Record<OrderEventKey, { enabled: boolean; body: string }>;
  history: SmsHistoryRow[];
}

function SmsStatusBadge({ status }: { status: string }) {
  const lower = status.toLowerCase();
  if (lower === "sent" || lower === "delivered") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
        <CheckCircle2 className="h-3 w-3" />
        {status}
      </span>
    );
  }
  if (lower === "failed" || lower === "undelivered") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-red-100 px-2 py-0.5 text-[11px] font-medium text-red-700 dark:bg-red-950/50 dark:text-red-300">
        <XCircle className="h-3 w-3" />
        {status}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
      {status}
    </span>
  );
}

function OrderSmsBody({
  orderId,
  active,
}: {
  orderId: string;
  active: boolean;
}) {
  const [data, setData] = useState<OrderSmsData | null>(null);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [eventKey, setEventKey] = useState<OrderEventKey>("orderPlaced");
  const [toPhone, setToPhone] = useState("");
  const [messageBody, setMessageBody] = useState("");

  const load = useCallback(async () => {
    if (!orderId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/sms`, {
        cache: "no-store",
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success && json.data) {
        const d = json.data as OrderSmsData;
        setData(d);
        setToPhone((prev) => prev || d.phone || "");
        setMessageBody(
          (prev) => prev || d.templates?.[eventKey]?.body || "",
        );
      }
    } finally {
      setLoading(false);
    }
  }, [orderId, eventKey]);

  useEffect(() => {
    if (active) {
      void load();
    }
  }, [active, load]);

  const handleEventChange = (next: OrderEventKey) => {
    setEventKey(next);
    if (data?.templates?.[next]?.body) {
      setMessageBody(data.templates[next].body);
    }
  };

  const handleSend = async () => {
    if (!messageBody.trim()) {
      toast.error("Enter an SMS message body.");
      return;
    }
    setSending(true);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/sms`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send",
          event: eventKey,
          body: messageBody.trim(),
          to: toPhone.trim() || undefined,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || json?.message || "Failed to send SMS");
      }
      toast.success("SMS sent successfully");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to send SMS");
    } finally {
      setSending(false);
    }
  };

  const handleRetry = async (deliveryId: string) => {
    setRetryingId(deliveryId);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/sms`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "retry", deliveryId }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || json?.message || "Resend failed");
      }
      toast.success("SMS resent successfully");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Resend failed");
    } finally {
      setRetryingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {data && (!data.smsEnabled || !data.smsConfigured) ? (
        <div className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
          SMS gateway is not enabled or missing API credentials. Configure Alpha
          SMS in Settings → SMS first.
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label className="text-xs font-medium">Recipient mobile</Label>
          <Input
            value={toPhone}
            onChange={(e) => setToPhone(e.target.value)}
            placeholder="017XXXXXXXX"
            className="h-9 text-sm"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-medium">Status template</Label>
          <Select
            value={eventKey}
            onValueChange={(v) => handleEventChange(v as OrderEventKey)}
          >
            <SelectTrigger className="h-9 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ORDER_SMS_EVENTS.map((ev) => (
                <SelectItem key={ev} value={ev}>
                  {SMS_TEMPLATE_META[ev].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <Label className="text-xs font-medium">SMS body</Label>
          <span
            className={cn(
              "font-mono text-[11px]",
              messageBody.length > (data?.charLimit ?? DEFAULT_SMS_CHAR_LIMIT)
                ? "font-medium text-destructive"
                : "text-muted-foreground",
            )}
          >
            {messageBody.length} / {data?.charLimit ?? DEFAULT_SMS_CHAR_LIMIT} chars (incl. spaces)
          </span>
        </div>
        <Textarea
          rows={3}
          maxLength={data?.charLimit ?? DEFAULT_SMS_CHAR_LIMIT}
          value={messageBody}
          onChange={(e) => setMessageBody(e.target.value)}
          placeholder="Type custom SMS or edit template..."
          className="text-sm"
        />
        <p className="text-[11px] text-muted-foreground">
          Variables:{" "}
          <code className="rounded bg-muted px-1">{"{storeName}"}</code>{" "}
          <code className="rounded bg-muted px-1">{"{customerName}"}</code>{" "}
          <code className="rounded bg-muted px-1">{"{orderNumber}"}</code>{" "}
          <code className="rounded bg-muted px-1">{"{total}"}</code>{" "}
          <code className="rounded bg-muted px-1">{"{trackingLink}"}</code>
        </p>
      </div>

      <div className="flex items-center justify-between gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={load}
          disabled={loading}
        >
          <RefreshCw
            className={cn("mr-1.5 h-3.5 w-3.5", loading && "animate-spin")}
          />
          Refresh history
        </Button>
        <Button
          type="button"
          size="sm"
          disabled={
            sending ||
            !data?.smsEnabled ||
            !data?.smsConfigured ||
            messageBody.length > (data?.charLimit ?? DEFAULT_SMS_CHAR_LIMIT)
          }
          onClick={handleSend}
        >
          {sending ? (
            <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
          ) : (
            <Send className="mr-1.5 h-3.5 w-3.5" />
          )}
          Send SMS
        </Button>
      </div>

      <div className="space-y-2 border-t pt-3">
        <p className="text-xs font-semibold text-foreground">
          Customer SMS History ({data?.history?.length ?? 0})
        </p>
        {loading && !data ? (
          <div className="flex items-center gap-2 py-4 text-xs text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading SMS history...
          </div>
        ) : !data?.history?.length ? (
          <p className="py-2 text-xs text-muted-foreground">
            No SMS sent for this order or customer yet.
          </p>
        ) : (
          <div className="max-h-[240px] space-y-2 overflow-y-auto pr-1">
            {data.history.map((row) => (
              <div
                key={row._id}
                className="rounded-lg border bg-muted/25 p-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <SmsStatusBadge status={row.status} />
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {row.to}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-muted-foreground">
                      {new Date(row.createdAt).toLocaleString()}
                    </span>
                    {row.status === "failed" || row.status === "undelivered" ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-6 px-2 text-[11px]"
                        disabled={retryingId === row._id}
                        onClick={() => handleRetry(row._id)}
                      >
                        {retryingId === row._id ? (
                          <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                        ) : (
                          <RotateCcw className="mr-1 h-3 w-3" />
                        )}
                        Resend
                      </Button>
                    ) : null}
                  </div>
                </div>
                <p className="mt-1.5 text-foreground">{row.body}</p>
                {row.lastError ? (
                  <p className="mt-1 text-[11px] text-destructive">
                    Error: {row.lastError}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function OrderSmsDialog({
  open,
  onOpenChange,
  orderId,
  orderNumber,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderId: string;
  orderNumber: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[540px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-semibold">
            <MessageSquare className="h-4 w-4" />
            SMS &amp; History — Order #{orderNumber}
          </DialogTitle>
          <DialogDescription className="text-sm">
            Send manual SMS updates, resend failed messages, and review customer
            SMS history.
          </DialogDescription>
        </DialogHeader>
        <OrderSmsBody orderId={orderId} active={open} />
      </DialogContent>
    </Dialog>
  );
}

export function OrderSmsCard({ orderId }: { orderId: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <MessageSquare className="h-4 w-4" />
          Customer SMS &amp; History
        </CardTitle>
        <CardDescription>
          Send manual status SMS, retry failed deliveries, and inspect SMS logs.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <OrderSmsBody orderId={orderId} active />
      </CardContent>
    </Card>
  );
}
