"use client";

import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  LayoutGrid,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/components/ui/toast-notification";

interface SubItem {
  id: string;
  title: string;
  href: string;
}

interface MegaItem {
  id: string;
  title: string;
  href: string;
  image?: string;
  badge?: string;
  visible: boolean;
  children: SubItem[];
}

interface MegaMenuConfig {
  enabled: boolean;
  buttonLabel: string;
  autoSyncCategories: boolean;
  showCategoryIcons: boolean;
  promoTitle: string;
  promoSubtitle: string;
  promoCtaLabel: string;
  promoHref: string;
  items: MegaMenuItem[];
}

type MegaMenuItem = MegaItem;

const DEFAULT_CONFIG: MegaMenuConfig = {
  enabled: true,
  buttonLabel: "All Categories",
  autoSyncCategories: true,
  showCategoryIcons: true,
  promoTitle: "Pure Mart BD Organics",
  promoSubtitle: "100% Pure & Lab-Tested Food Essentials",
  promoCtaLabel: "Explore Offers",
  promoHref: "/collections/offer-zone",
  items: [],
};

export default function AdminMegaMenuPage() {
  const [config, setConfig] = useState<MegaMenuConfig>(DEFAULT_CONFIG);
  const [liveCategories, setLiveCategories] = useState<MegaMenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/mega-menu", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        if (json?.success && json?.data) {
          setConfig(json.data.config || DEFAULT_CONFIG);
          setLiveCategories(
            Array.isArray(json.data.liveCategories)
              ? json.data.liveCategories
              : [],
          );
        }
      })
      .catch(() => toast.error("Failed to load Mega Menu settings"))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/mega-menu", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "Failed to save Mega Menu");
      }
      toast.success("Mega Menu saved & live on storefront!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save Mega Menu");
    } finally {
      setSaving(false);
    }
  };

  const handleSyncCategories = () => {
    if (liveCategories.length === 0) {
      toast.error("No active categories found in catalog");
      return;
    }
    setConfig((prev) => ({
      ...prev,
      items: liveCategories.map((cat) => ({
        ...cat,
        children: cat.children.map((c) => ({ ...c })),
      })),
    }));
    toast.success(`Synced ${liveCategories.length} categories into Mega Menu`);
  };

  const handleAddCategory = () => {
    const id = `custom-${Date.now()}`;
    setConfig((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          id,
          title: "New Category",
          href: "/products",
          badge: "",
          visible: true,
          children: [],
        },
      ],
    }));
  };

  const updateItem = (idx: number, patch: Partial<MegaMenuItem>) => {
    setConfig((prev) => ({
      ...prev,
      items: prev.items.map((it, i) => (i === idx ? { ...it, ...patch } : it)),
    }));
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    setConfig((prev) => {
      const next = [...prev.items];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...prev, items: next };
    });
  };

  const removeItem = (idx: number) => {
    setConfig((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== idx),
    }));
  };

  const addSubItem = (idx: number) => {
    setConfig((prev) => ({
      ...prev,
      items: prev.items.map((it, i) =>
        i === idx
          ? {
              ...it,
              children: [
                ...it.children,
                {
                  id: `sub-${Date.now()}`,
                  title: "Subcategory",
                  href: it.href,
                },
              ],
            }
          : it,
      ),
    }));
  };

  const updateSubItem = (
    idx: number,
    subIdx: number,
    patch: Partial<SubItem>,
  ) => {
    setConfig((prev) => ({
      ...prev,
      items: prev.items.map((it, i) =>
        i === idx
          ? {
              ...it,
              children: it.children.map((sub, si) =>
                si === subIdx ? { ...sub, ...patch } : sub,
              ),
            }
          : it,
      ),
    }));
  };

  const removeSubItem = (idx: number, subIdx: number) => {
    setConfig((prev) => ({
      ...prev,
      items: prev.items.map((it, i) =>
        i === idx
          ? {
              ...it,
              children: it.children.filter((_, si) => si !== subIdx),
            }
          : it,
      ),
    }));
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold">
            <LayoutGrid className="h-6 w-6 text-primary" />
            <span>Dynamic Mega Menu</span>
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Configure the storefront Rokomari-style category mega menu, auto-sync
            new categories, and customize featured promos.
          </p>
        </div>

        <Button onClick={handleSave} disabled={saving} className="gap-2">
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          <span>{saving ? "Saving..." : "Save Mega Menu"}</span>
        </Button>
      </div>

      {/* General Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">General &amp; Promo Settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <p className="text-sm font-medium">Enable Mega Menu</p>
                <p className="text-xs text-muted-foreground">
                  Show All Categories button in navbar
                </p>
              </div>
              <Switch
                checked={config.enabled}
                onCheckedChange={(v) =>
                  setConfig((p) => ({ ...p, enabled: v }))
                }
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <p className="text-sm font-medium">Auto-Sync New Categories</p>
                <p className="text-xs text-muted-foreground">
                  Automatically append newly added categories
                </p>
              </div>
              <Switch
                checked={config.autoSyncCategories}
                onCheckedChange={(v) =>
                  setConfig((p) => ({ ...p, autoSyncCategories: v }))
                }
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <p className="text-sm font-medium">Show Category Icons</p>
                <p className="text-xs text-muted-foreground">
                  Display thumbnails beside category names
                </p>
              </div>
              <Switch
                checked={config.showCategoryIcons}
                onCheckedChange={(v) =>
                  setConfig((p) => ({ ...p, showCategoryIcons: v }))
                }
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="megaButtonLabel">Trigger Button Label</Label>
              <Input
                id="megaButtonLabel"
                value={config.buttonLabel}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, buttonLabel: e.target.value }))
                }
                placeholder="All Categories"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="promoTitle">Right-Pane Promo Title</Label>
              <Input
                id="promoTitle"
                value={config.promoTitle}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, promoTitle: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="promoSubtitle">Right-Pane Promo Subtitle</Label>
              <Input
                id="promoSubtitle"
                value={config.promoSubtitle}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, promoSubtitle: e.target.value }))
                }
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="promoCtaLabel">Promo Button Text</Label>
                <Input
                  id="promoCtaLabel"
                  value={config.promoCtaLabel}
                  onChange={(e) =>
                    setConfig((p) => ({ ...p, promoCtaLabel: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="promoHref">Promo Link</Label>
                <Input
                  id="promoHref"
                  value={config.promoHref}
                  onChange={(e) =>
                    setConfig((p) => ({ ...p, promoHref: e.target.value }))
                  }
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Menu Items */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base">
              Mega Menu Categories ({config.items.length})
            </CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              {config.items.length === 0
                ? `Currently using all ${liveCategories.length} live catalog categories automatically. Click "Sync Live Categories" to customize order, badges, or subcategories.`
                : "Customize order, badges, visibility, and subcategories."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSyncCategories}
              className="gap-1.5"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Sync Live Categories ({liveCategories.length})</span>
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleAddCategory}
              className="gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Category</span>
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {config.items.length === 0 ? (
            <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
              No custom overrides saved yet — the storefront Mega Menu is
              automatically displaying your {liveCategories.length} live catalog
              categories. Click <strong>Sync Live Categories</strong> above if
              you want to customize or reorder them.
            </div>
          ) : (
            config.items.map((item, idx) => (
              <div
                key={item.id}
                className="space-y-3 rounded-lg border bg-card p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="grid flex-1 gap-3 sm:grid-cols-4">
                    <Input
                      value={item.title}
                      onChange={(e) =>
                        updateItem(idx, { title: e.target.value })
                      }
                      placeholder="Category Title"
                    />
                    <Input
                      value={item.href}
                      onChange={(e) =>
                        updateItem(idx, { href: e.target.value })
                      }
                      placeholder="/products?category=..."
                    />
                    <Input
                      value={item.badge || ""}
                      onChange={(e) =>
                        updateItem(idx, { badge: e.target.value })
                      }
                      placeholder="Badge (e.g. Hot, New)"
                    />
                    <Input
                      value={item.image || ""}
                      onChange={(e) =>
                        updateItem(idx, { image: e.target.value })
                      }
                      placeholder="Icon / Image URL (optional)"
                    />
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Switch
                      checked={item.visible}
                      onCheckedChange={(v) => updateItem(idx, { visible: v })}
                      aria-label="Toggle visibility"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => moveItem(idx, -1)}
                      disabled={idx === 0}
                    >
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => moveItem(idx, 1)}
                      disabled={idx === config.items.length - 1}
                    >
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeItem(idx)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {/* Subcategories */}
                <div className="space-y-2 border-t pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-muted-foreground">
                      Subcategories ({item.children.length})
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => addSubItem(idx)}
                      className="h-7 gap-1 px-2 text-xs"
                    >
                      <Plus className="h-3 w-3" />
                      <span>Add Subcategory</span>
                    </Button>
                  </div>

                  {item.children.length > 0 ? (
                    <div className="grid gap-2 sm:grid-cols-2">
                      {item.children.map((sub, subIdx) => (
                        <div key={sub.id} className="flex items-center gap-2">
                          <Input
                            value={sub.title}
                            onChange={(e) =>
                              updateSubItem(idx, subIdx, {
                                title: e.target.value,
                              })
                            }
                            placeholder="Subcategory name"
                            className="h-8 text-xs"
                          />
                          <Input
                            value={sub.href}
                            onChange={(e) =>
                              updateSubItem(idx, subIdx, {
                                href: e.target.value,
                              })
                            }
                            placeholder="/products?category=..."
                            className="h-8 text-xs"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => removeSubItem(idx, subIdx)}
                            className="h-8 w-8 shrink-0 text-destructive"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
