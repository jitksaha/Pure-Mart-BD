"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { toast } from "@/components/ui/toast-notification";
import {
  buildShortTrackingPath,
  buildShortTrackingUrl,
} from "@/lib/orders/short-tracking-link";

export function OrderShortTrackingCard({
  orderNumber,
}: {
  orderNumber: string;
}) {
  const [copied, setCopied] = useState(false);
  const shortPath = buildShortTrackingPath(orderNumber);
  const shortUrl = buildShortTrackingUrl(orderNumber);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildShortTrackingUrl(orderNumber));
      setCopied(true);
      toast.success("Short tracking link copied");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy link");
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Link2 className="h-4 w-4 text-primary" />
          Short Tracking Link
        </CardTitle>
        <CardDescription>
          Share this short link in SMS or chat — customers can check live order
          &amp; courier status anytime.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2">
          <code className="min-w-0 flex-1 truncate font-mono text-xs text-foreground">
            {shortUrl}
          </code>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7 shrink-0"
            onClick={() => void handleCopy()}
            aria-label="Copy short tracking link"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7 shrink-0"
            asChild
            aria-label="Open short tracking link"
          >
            <a href={shortPath} target="_blank" rel="noreferrer">
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
