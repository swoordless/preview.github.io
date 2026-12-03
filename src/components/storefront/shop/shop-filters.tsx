"use client";

import { useRouter } from "next/navigation";
import { ArrowUpDown, Smartphone } from "lucide-react";

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { groupPhoneModelsByBrand, PHONE_MODELS } from "@/lib/catalog/catalog-config";
import {
  buildShopHref,
  SHOP_SORT_OPTIONS,
  type ShopSearchParams,
} from "@/lib/catalog/shop-url";

const deviceItems = [
  { value: "all", label: "All devices" },
  ...PHONE_MODELS.map((model) => ({ value: model.id, label: model.name })),
];

const sortItems = SHOP_SORT_OPTIONS.map((option) => ({
  value: option.value,
  label: option.label,
}));

export function ShopFilters({ params }: { params: ShopSearchParams }) {
  const router = useRouter();
  const groups = groupPhoneModelsByBrand();

  function update(patch: Partial<ShopSearchParams>) {
    router.push(buildShopHref(params, { ...patch, page: 1 }), { scroll: false });
  }

  return (
    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
      <div>
        <label htmlFor="shop-device" className="sr-only">
          Filter by device
        </label>
        <Select
          value={params.phone ?? "all"}
          onValueChange={(value) =>
            update({ phone: value === "all" ? undefined : String(value) })
          }
          items={deviceItems}
        >
          <SelectTrigger
            id="shop-device"
            className="h-11 w-full justify-between gap-2 rounded-full border-line bg-white px-4 text-[0.8125rem] sm:w-48"
          >
            <Smartphone className="size-3.5 text-stone" strokeWidth={1.6} />
            <SelectValue placeholder="All devices" />
          </SelectTrigger>
          <SelectContent align="start" alignItemWithTrigger={false}>
            <SelectItem value="all">All devices</SelectItem>
            {groups.map((group) => (
              <SelectGroup key={group.brand}>
                <SelectLabel>{group.brand}</SelectLabel>
                {group.models.map((model) => (
                  <SelectItem key={model.id} value={model.id}>
                    {model.name}
                  </SelectItem>
                ))}
              </SelectGroup>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <label htmlFor="shop-sort" className="sr-only">
          Sort products
        </label>
        <Select
          value={params.sort ?? "featured"}
          onValueChange={(value) => update({ sort: String(value) as ShopSearchParams["sort"] })}
          items={sortItems}
        >
          <SelectTrigger
            id="shop-sort"
            className="h-11 w-full justify-between gap-2 rounded-full border-line bg-white px-4 text-[0.8125rem] sm:w-48"
          >
            <ArrowUpDown className="size-3.5 text-stone" strokeWidth={1.6} />
            <SelectValue placeholder="Featured" />
          </SelectTrigger>
          <SelectContent align="end" alignItemWithTrigger={false}>
            {SHOP_SORT_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
