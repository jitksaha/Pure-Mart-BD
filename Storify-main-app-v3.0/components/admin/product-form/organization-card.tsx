"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useWatch, type UseFormReturn } from "react-hook-form";
import { Plus, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { CategoryPicker } from "@/components/admin/product-form/category-picker";
import type {
  Brand,
  Category,
  CollectionOption,
  ProductFormData,
} from "@/components/admin/product-form/schema";

// Sentinel for "no brand" — SearchableSelect has no empty-value option, so the
// clear choice rides along as a regular option and maps back to "".
const NO_BRAND = "none";

interface OrganizationCardProps {
  form: UseFormReturn<ProductFormData>;
  categories: Category[];
  brands: Brand[];
  availableCollections: CollectionOption[];
  /**
   * Whether `categories` is an answer. Only a "ready" empty list means the
   * store has no categories; while loading, or after the list failed to
   * load, "create a category first" would send the merchant off to make one
   * they already have.
   */
  categoriesState?: "loading" | "unavailable" | "ready";
}

export function OrganizationCard({
  form,
  categories,
  brands,
  availableCollections,
  categoriesState = "ready",
}: OrganizationCardProps) {
  const t = useTranslations();
  const [tagInput, setTagInput] = useState("");
  const [collectionSearchValue, setCollectionSearchValue] = useState("");
  const [showCollectionDropdown, setShowCollectionDropdown] = useState(false);

  const watchedCollectionIds =
    useWatch({ control: form.control, name: "collectionIds" }) || [];
  const watchedCategories =
    useWatch({ control: form.control, name: "categories" }) || [];
  const watchedTags = useWatch({ control: form.control, name: "tags" }) || [];

  const handleAddTag = () => {
    const next = tagInput.trim();
    if (!next) return;
    const current = form.getValues("tags");
    if (!current.includes(next)) form.setValue("tags", [...current, next]);
    setTagInput("");
  };

  const handleRemoveTag = (tag: string) => {
    const current = form.getValues("tags");
    form.setValue(
      "tags",
      current.filter((t) => t !== tag),
    );
  };

  const handleToggleCollectionId = (collectionId: string) => {
    const currentIds = form.getValues("collectionIds");
    form.setValue(
      "collectionIds",
      currentIds.includes(collectionId)
        ? currentIds.filter((id) => id !== collectionId)
        : [...currentIds, collectionId],
    );
    setShowCollectionDropdown(false);
    setCollectionSearchValue("");
  };

  const handleRemoveCollectionId = (collectionId: string) => {
    const currentIds = form.getValues("collectionIds");
    form.setValue(
      "collectionIds",
      currentIds.filter((id) => id !== collectionId),
    );
  };

  const filteredCollections = availableCollections.filter((col) => {
    const selectedIds = form.getValues("collectionIds");
    if (selectedIds.includes(col._id)) return false;
    if (!collectionSearchValue.trim()) return true;
    return col.title
      .toLowerCase()
      .includes(collectionSearchValue.toLowerCase());
  });

  return (
    <Card className="gap-2">
      <CardHeader>
        <CardTitle>
          {t("admin.productForm.sections.organization")}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <FormField
          control={form.control}
          name="category"
          render={({ field }) => {
            const selectedCategoryIds =
              watchedCategories.length > 0
                ? watchedCategories
                : field.value
                  ? [field.value]
                  : [];

            return (
              <FormItem>
                <FormLabel>
                  {t("admin.productForm.fields.category")} *
                </FormLabel>
                <FormControl>
                  <CategoryPicker
                    categories={categories}
                    value={field.value}
                    onChange={field.onChange}
                    multiple
                    selectedIds={selectedCategoryIds}
                    onChangeSelected={(nextIds) => {
                      form.setValue("categories", nextIds, {
                        shouldDirty: true,
                      });
                    }}
                    labels={{
                      selectCategory: t(
                        "admin.productForm.placeholders.category",
                      ),
                      searchCategories: t(
                        "admin.productForm.placeholders.searchCategories",
                      ),
                      clear: t("common.clear"),
                      noCategories:
                        categoriesState === "loading"
                          ? t("admin.productForm.formOptions.loadingCategories")
                          : categoriesState === "unavailable"
                            ? t("admin.productForm.formOptions.categoriesUnavailable")
                            : t("admin.productForm.noCategories"),
                      noMatches: t(
                        "admin.productForm.noCategoryMatches",
                        {
                          query: "{query}",
                        },
                      ),
                    }}
                  />
                </FormControl>
                {selectedCategoryIds.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {selectedCategoryIds.map((catId) => {
                      const cat = categories.find((c) => c._id === catId);
                      if (!cat) return null;
                      return (
                        <Badge
                          key={catId}
                          variant="secondary"
                          className="gap-1 pr-1 font-normal"
                        >
                          <span className="truncate max-w-[180px]">
                            {cat.name}
                          </span>
                          <button
                            type="button"
                            aria-label={`Remove ${cat.name}`}
                            onClick={() => {
                              const nextIds = selectedCategoryIds.filter(
                                (id) => id !== catId,
                              );
                              form.setValue("categories", nextIds, {
                                shouldDirty: true,
                              });
                              field.onChange(nextIds[0] ?? "");
                            }}
                            className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </Badge>
                      );
                    })}
                  </div>
                ) : null}
                <FormMessage />
              </FormItem>
            );
          }}
        />

        <FormField
          control={form.control}
          name="brand"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                {t("admin.productForm.fields.brand")}
              </FormLabel>
              <FormControl>
                <SearchableSelect
                  options={[
                    {
                      value: NO_BRAND,
                      label: t("admin.productForm.noBrand"),
                    },
                    ...brands.map((brand) => ({
                      value: brand._id,
                      label: brand.name,
                    })),
                  ]}
                  value={field.value || NO_BRAND}
                  onValueChange={(value) =>
                    field.onChange(value === NO_BRAND ? "" : value)
                  }
                  placeholder={t(
                    "admin.productForm.placeholders.brand",
                  )}
                  searchPlaceholder={t(
                    "admin.productForm.placeholders.searchBrands",
                  )}
                  emptyText={t("common.noResults")}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="productType"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                {t("admin.productForm.fields.type")}
              </FormLabel>
              <FormControl>
                <Input
                  placeholder={t("admin.productForm.fields.type")}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="space-y-2">
          <FormLabel>
            {t("admin.productForm.fields.collections")}
          </FormLabel>
          <div
            className="relative"
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) {
                setTimeout(() => setShowCollectionDropdown(false), 150);
              }
            }}
          >
            <Input
              placeholder={t(
                "admin.productForm.placeholders.searchCollections",
              )}
              value={collectionSearchValue}
              onChange={(e) => {
                setCollectionSearchValue(e.target.value);
                setShowCollectionDropdown(true);
              }}
              onFocus={() => setShowCollectionDropdown(true)}
            />
            {showCollectionDropdown &&
              filteredCollections.length > 0 && (
                <div className="absolute z-50 mt-1 w-full rounded-md border bg-popover shadow-md max-h-48 overflow-y-auto">
                  {filteredCollections.map((col) => (
                    <button
                      key={col._id}
                      type="button"
                      className="w-full text-left px-3 py-2 text-sm hover:bg-accent hover:text-accent-foreground transition-colors"
                      onClick={() => handleToggleCollectionId(col._id)}
                    >
                      {col.title}
                    </button>
                  ))}
                </div>
              )}
            {showCollectionDropdown &&
              filteredCollections.length === 0 && (
                <div className="absolute z-50 mt-1 w-full rounded-md border bg-popover shadow-md">
                  <div className="px-3 py-2 text-sm text-muted-foreground">
                    {availableCollections.length === 0
                      ? t("admin.productForm.noCollections")
                      : t("admin.productForm.noCollectionMatches")}
                  </div>
                </div>
              )}
          </div>
          {/* Selected collections */}
          <div className="flex flex-wrap gap-2 mt-2">
            {watchedCollectionIds.map((id) => {
              const col = availableCollections.find(
                (c) => c._id === id,
              );
              return (
                <Badge
                  key={id}
                  variant="secondary"
                  className="cursor-pointer"
                  onClick={() => handleRemoveCollectionId(id)}
                >
                  {col?.title || id}
                  <X className="ml-1 h-3 w-3" />
                </Badge>
              );
            })}
          </div>
        </div>

        <Separator />

        <div className="space-y-2">
          <FormLabel>
            {t("admin.productForm.fields.tags")}
          </FormLabel>
          <div className="flex gap-2">
            <Input
              placeholder={t(
                "admin.productForm.placeholders.addTag",
              )}
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddTag();
                }
              }}
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={handleAddTag}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex flex-wrap gap-2 mt-2">
            {watchedTags.map((tag) => (
              <Badge
                key={tag}
                variant="secondary"
                className="cursor-pointer"
                onClick={() => handleRemoveTag(tag)}
              >
                {tag}
                <X className="ml-1 h-3 w-3" />
              </Badge>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
