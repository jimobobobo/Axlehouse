import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  CarFront,
  CircleDot,
  Cog,
  Lamp,
  Layers,
  Lightbulb,
  Package,
  Shield,
  Sofa,
  Truck,
  Warehouse,
} from "lucide-react";
import { AffiliateDisclosure } from "@/components/affiliate-disclosure";
import { GarageStage } from "@/components/garage-stage";
import { SellerLink } from "@/components/seller-link";
import {
  CATEGORIES,
  TIRE_SIZE_CHOICES,
  bedOrderNote,
  catalogPriceLabel,
  categoryLabel,
  fitsTruck,
  formatMoney,
  productById,
  productVisible,
  productsFor,
  ratingLabel,
  settingPrompt,
  sortPrice,
  wheelFitLabel,
  type CatalogProduct,
  type CategoryId,
} from "@/lib/accessory-catalog";
import {
  currentRocker,
  ownersPaid,
  productLabel,
  type InstalledPart,
} from "@/lib/accessory-state";
import { documentsForVehicle, kindLabel, type StoredDocument } from "@/lib/documents";
import type { Mods, Vehicle } from "@/lib/fleet";
import { todayIso } from "@/lib/logs";
import type { WeatherNow } from "@/lib/weather";
import { amazonAffiliateActive, displayedOfferIsAffiliate, visibleOffers } from "@/lib/affiliate/links";
import { useAffiliateConfig } from "@/lib/commerce/use-affiliate-config";
import { sponsoredForScreen } from "@/lib/partners";
import type { AffiliateConfig } from "@/lib/affiliate/config";

type SortId = "popular" | "price" | "rating";
type View =
  | { kind: "home" }
  | { kind: "category"; category: CategoryId }
  | { kind: "product"; productId: string }
  | { kind: "installed" };

const ICONS: Record<CategoryId, typeof Shield> = {
  sliders: Shield,
  racks: Layers,
  lift: Cog,
  tires: CircleDot,
  wheels: CircleDot,
  skids: Package,
  bumpers: CarFront,
  lighting: Lamp,
  grille: Truck,
  bed: Warehouse,
  interior: Sofa,
};

export function AccessoriesPanel({
  vehicle,
  mods,
  weather,
  accent,
  installed,
  installedByVehicle,
  settings,
  documents,
  onSettings,
  onInstall,
  onRemove,
  onBrand,
  openProductId = null,
  onProductOpened,
}: {
  vehicle: Vehicle;
  mods: Mods;
  weather: WeatherNow;
  accent: string;
  installed: InstalledPart[];
  installedByVehicle: Record<string, InstalledPart[]>;
  settings: { bedLength: "5" | "6" | null; kdss: "yes" | "no" | null; tireSize: string | null };
  documents: StoredDocument[];
  onSettings: (next: { bedLength: "5" | "6" | null; kdss: "yes" | "no" | null; tireSize: string | null }) => void;
  onInstall: (part: InstalledPart) => void;
  onRemove: (id: string) => void;
  onBrand: (id: string, brand: string) => void;
  openProductId?: string | null;
  onProductOpened?: () => void;
}) {
  const [view, setView] = useState<View>({ kind: "home" });
  const [sort, setSort] = useState<SortId>("popular");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const truck = vehicle.id === "tacoma" || vehicle.id === "4runner";
  const ctx = { vehicleId: vehicle.id, year: vehicle.year, settings };
  const vehicleDocs = documentsForVehicle(documents, vehicle.id) as StoredDocument[];
  const affiliateConfig = useAffiliateConfig();
  const sponsored = truck ? sponsoredForScreen(vehicle.id) : null;

  useEffect(() => {
    if (!openProductId) return;
    setView({ kind: "product", productId: openProductId });
    onProductOpened?.();
  }, [openProductId, onProductOpened]);

  const popular = useMemo(() => {
    if (!truck) return [];
    return productsFor(ctx)
      .filter((product) => product.popular && !installed.some((part) => part.productId === product.id))
      .slice(0, 6);
  }, [truck, vehicle.id, vehicle.year, settings, installed]);

  return (
    <section className="space-y-4" aria-label="Accessories">
      <div className="flex items-center justify-between gap-3">
        <p className={"font-label text-sm tracking-[0.18em] uppercase " + accent}>Accessories</p>
        <div className="flex items-center gap-3">
          {truck ? (
            <button type="button" onClick={() => setSettingsOpen(true)} className="min-h-11 text-sm text-brass">
              Truck settings
            </button>
          ) : null}
          {view.kind !== "home" ? (
            <button type="button" onClick={() => setView({ kind: "home" })} className="min-h-11 text-sm text-brass">
              Back to shop
            </button>
          ) : null}
        </div>
      </div>

      <div className="relative h-36 overflow-hidden rounded-3xl border border-white/15 sm:h-48">
        <GarageStage vehicle={vehicle} mods={mods} weather={weather} />
      </div>

      {truck && settingsOpen ? (
        <SettingsSheet vehicle={vehicle} settings={settings} onSettings={onSettings} onClose={() => setSettingsOpen(false)} />
      ) : null}

      {!truck ? (
        <>
          <div className="rounded-3xl border border-white/15 bg-black/35 p-4">
            <p className="text-sm text-white">The catalog for this {vehicle.short} is coming.</p>
            <p className="mt-2 text-sm text-mute">The photo stays as shot. Nothing is drawn on it.</p>
          </div>
          {vehicle.id === "elantra" ? (
            <InstalledList parts={installed} onRemove={onRemove} onBrand={onBrand} />
          ) : null}
        </>
      ) : null}

      {truck && view.kind === "home" ? (
        <>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {CATEGORIES.filter((category) => vehicle.id === "tacoma" || category.id !== "bed").map((category) => {
              const Icon = ICONS[category.id];
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => setView({ kind: "category", category: category.id })}
                  className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-white/25 px-3 text-sm text-white"
                >
                  <Icon className="size-4 text-brass" />
                  {category.label}
                </button>
              );
            })}
          </div>

          <div>
            <p className="mb-2 font-label text-xs tracking-[0.16em] text-brass uppercase">
              Most popular for your {vehicle.year} {vehicle.short}
            </p>
            <AffiliateDisclosure
              show={popular.some((product) => displayedOfferIsAffiliate(product, affiliateConfig))}
              amazon={amazonAffiliateActive(affiliateConfig) && popular.some((product) => visibleOffers(product, affiliateConfig).some((offer) => offer.programId === "amazon" || offer.seller === "Amazon"))}
            />
            {popular.length === 0 ? (
              <p className="text-sm text-mute">Popular picks for this truck are already on the build, or they need a setting first.</p>
            ) : (
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {popular.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    fits={fitsTruck(product, ctx)}
                    paid={ownersPaid(installedByVehicle, product.id)}
                    tireSize={settings.tireSize}
                    vehicleId={vehicle.id}
                    bedNote={bedOrderNote(product, settings)}
                    onOpen={() => setView({ kind: "product", productId: product.id })}
                  />
                ))}
              </div>
            )}
            {sponsored ? (
              <a
                href={sponsored.destinationUrl}
                target="_blank"
                rel="sponsored nofollow noopener"
                className="mt-3 block rounded-2xl border border-brass/40 bg-white/5 p-3"
              >
                <span className="text-[11px] tracking-[0.16em] text-brass uppercase">Sponsored</span>
                <span className="mt-1 block text-sm text-white">{sponsored.name}</span>
              </a>
            ) : null}
          </div>

          <InstalledList
            parts={installed}
            onOpen={() => setView({ kind: "installed" })}
            onRemove={onRemove}
            onBrand={onBrand}
            onOpenProduct={(id) => setView({ kind: "product", productId: id })}
            compact
          />
        </>
      ) : null}

      {truck && view.kind === "category" ? (
        <CategoryPage
          vehicle={vehicle}
          category={view.category}
          ctx={ctx}
          sort={sort}
          onSort={setSort}
          installedByVehicle={installedByVehicle}
          onOpen={(productId) => setView({ kind: "product", productId })}
          onOpenSettings={() => setSettingsOpen(true)}
          affiliateConfig={affiliateConfig}
        />
      ) : null}

      {truck && view.kind === "product" ? (
        <ProductPage
          product={productById(view.productId)}
          ctx={ctx}
          installed={installed}
          installedByVehicle={installedByVehicle}
          documents={vehicleDocs}
          onInstall={onInstall}
          onRemove={onRemove}
          affiliateConfig={affiliateConfig}
        />
      ) : null}

      {truck && view.kind === "installed" ? (
        <InstalledList
            parts={installed}
            onRemove={onRemove}
            onBrand={onBrand}
            onOpenProduct={(id) => setView({ kind: "product", productId: id })}
          />
      ) : null}
    </section>
  );
}

function SettingsSheet({
  vehicle,
  settings,
  onSettings,
  onClose,
}: {
  vehicle: Vehicle;
  settings: { bedLength: "5" | "6" | null; kdss: "yes" | "no" | null; tireSize: string | null };
  onSettings: (next: { bedLength: "5" | "6" | null; kdss: "yes" | "no" | null; tireSize: string | null }) => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-40 grid place-items-end bg-black/60 p-4 sm:place-items-center" role="dialog" aria-label="Truck settings">
      <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#14110f] p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="font-label text-xs tracking-[0.16em] text-brass uppercase">Truck settings</p>
        <button type="button" onClick={onClose} className="min-h-11 text-sm text-brass">
          Done
        </button>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {vehicle.id === "tacoma" ? (
          <label className="block text-xs text-mute">
            Bed length
            <select
              value={settings.bedLength ?? ""}
              onChange={(event) =>
                onSettings({
                  ...settings,
                  bedLength: event.target.value === "5" || event.target.value === "6" ? event.target.value : null,
                })
              }
              className="mt-1 min-h-11 w-full rounded-xl border border-white/25 bg-black/40 px-3 text-sm text-bone"
            >
              <option value="">Not set</option>
              <option value="5">5 ft</option>
              <option value="6">6 ft</option>
            </select>
          </label>
        ) : null}
        {vehicle.id === "4runner" ? (
          <label className="block text-xs text-mute">
            KDSS
            <select
              value={settings.kdss ?? ""}
              onChange={(event) =>
                onSettings({
                  ...settings,
                  kdss: event.target.value === "yes" || event.target.value === "no" ? event.target.value : null,
                })
              }
              className="mt-1 min-h-11 w-full rounded-xl border border-white/25 bg-black/40 px-3 text-sm text-bone"
            >
              <option value="">Not set</option>
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
          </label>
        ) : null}
        <label className="block text-xs text-mute">
          Tire size
          <select
            value={settings.tireSize ?? ""}
            onChange={(event) => onSettings({ ...settings, tireSize: event.target.value || null })}
            className="mt-1 min-h-11 w-full rounded-xl border border-white/25 bg-black/40 px-3 text-sm text-bone"
          >
            <option value="">Not set</option>
            {TIRE_SIZE_CHOICES.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
      </div>
      {vehicle.id === "4runner" ? (
        <p className="mt-3 text-xs text-mute">The TRD front skid installed on this 4Runner doesn't fit KDSS trucks, so it most likely has no KDSS.</p>
      ) : null}
      {settings.tireSize ? null : (
        <p className="mt-2 text-xs text-mute">Tire cards list the 17 and 18 inch sizes. Wheel cards show 6x5.5 and the offset when the seller lists one.</p>
      )}
      </div>
    </div>
  );
}

function CategoryPage({
  vehicle,
  category,
  ctx,
  sort,
  onSort,
  installedByVehicle,
  onOpen,
  onOpenSettings,
  affiliateConfig,
}: {
  vehicle: Vehicle;
  category: CategoryId;
  ctx: { vehicleId: string; year: number; settings: { bedLength: "5" | "6" | null; kdss: "yes" | "no" | null; tireSize: string | null } };
  sort: SortId;
  onSort: (sort: SortId) => void;
  installedByVehicle: Record<string, InstalledPart[]>;
  onOpen: (id: string) => void;
  onOpenSettings: () => void;
  affiliateConfig: AffiliateConfig;
}) {
  const prompt = settingPrompt(vehicle.id, category, ctx.settings);
  const products = productsFor(ctx, category).slice().sort((a, b) => {
    if (sort === "price") return sortPrice(a) - sortPrice(b);
    if (sort === "rating") return (b.rating ?? -1) - (a.rating ?? -1);
    return Number(b.popular) - Number(a.popular);
  });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-lg text-white">{categoryLabel(category)}</p>
        <label className="text-xs text-mute">
          Sort
          <select
            value={sort}
            onChange={(event) => onSort(event.target.value as SortId)}
            className="ml-2 min-h-11 rounded-full border border-white/25 bg-black/40 px-3 text-sm text-bone"
          >
            <option value="popular">Popular</option>
            <option value="price">Price</option>
            <option value="rating">Rating</option>
          </select>
        </label>
      </div>
      {prompt ? (
        <p className="text-sm text-brass">
          {prompt}{" "}
          <button type="button" onClick={onOpenSettings} className="underline">
            Truck settings
          </button>
        </p>
      ) : null}
      {category === "tires" || category === "wheels" ? (
        <p className="text-xs text-mute">
          {ctx.settings.tireSize
            ? `Showing sizes that match ${ctx.settings.tireSize}.`
            : "Sizes are notes. Both trucks use a 6x5.5 bolt pattern."}
        </p>
      ) : null}
      <AffiliateDisclosure
        show={products.some((product) => displayedOfferIsAffiliate(product, affiliateConfig))}
        amazon={amazonAffiliateActive(affiliateConfig) && products.some((product) => visibleOffers(product, affiliateConfig).some((offer) => offer.seller === "Amazon"))}
      />
      {products.length === 0 ? (
        <p className="text-sm text-mute">No catalog parts in this category for the current settings.</p>
      ) : (
        <div className="grid gap-2">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              fits={fitsTruck(product, ctx)}
              paid={ownersPaid(installedByVehicle, product.id)}
              tireSize={ctx.settings.tireSize}
              vehicleId={vehicle.id}
              bedNote={bedOrderNote(product, ctx.settings)}
              onOpen={() => onOpen(product.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function ProductCard({
  product,
  fits,
  paid,
  tireSize,
  vehicleId,
  bedNote,
  onOpen,
}: {
  product: CatalogProduct;
  fits: boolean;
  paid: number | null;
  tireSize: string | null;
  vehicleId: string;
  bedNote: string | null;
  onOpen: () => void;
}) {
  const rating = ratingLabel(product);
  const wheelFit = wheelFitLabel(product, vehicleId);
  return (
    <button type="button" onClick={onOpen} className="flex w-full gap-3 rounded-2xl border border-white/10 bg-white/5 p-3 text-left">
      <ProductPhoto product={product} />
      <span className="min-w-0 flex-1">
        <span className="block text-xs text-brass">{product.brand}</span>
        <span className="block text-sm text-white">{product.name}</span>
        <span className="mt-1 block text-sm text-bone">{paid !== null ? `Owners paid ${formatMoney(paid)}` : catalogPriceLabel(product)}</span>
        {rating ? <span className="mt-1 block text-xs text-mute">{rating}</span> : null}
        <span className="mt-1 block text-xs text-mute">{product.reviewSummary[0]}</span>
        {product.category === "tires" ? (
          <span className="mt-1 block text-xs text-mute">
            {tireSize ? `Size ${tireSize}` : `Sizes: ${(product.tireSizes ?? []).join(", ") || "see seller"}`}
          </span>
        ) : null}
        {wheelFit ? <span className="mt-1 block text-xs text-mute">{wheelFit}</span> : null}
        {bedNote ? <span className="mt-1 block text-xs text-brass">{bedNote}</span> : null}
        {fits ? <span className="mt-2 inline-flex rounded-full border border-brass/60 px-2 py-0.5 text-[11px] text-brass">Fits your truck</span> : null}
      </span>
    </button>
  );
}

function ProductPhoto({ product }: { product: CatalogProduct }) {
  const Icon = ICONS[product.category] ?? Lightbulb;
  const [failed, setFailed] = useState(false);
  if (!product.imageUrl || failed) {
    return (
      <span className="grid size-20 shrink-0 place-items-center rounded-xl border border-white/10 bg-black/40 text-brass">
        <Icon className="size-7" />
      </span>
    );
  }
  return (
    <img
      src={product.imageUrl}
      alt=""
      loading="lazy"
      referrerPolicy="no-referrer"
      className="size-20 shrink-0 rounded-xl object-cover"
      onError={() => setFailed(true)}
    />
  );
}

function ProductPage({
  product,
  ctx,
  installed,
  installedByVehicle,
  documents,
  onInstall,
  onRemove,
  affiliateConfig,
}: {
  product: CatalogProduct | undefined;
  ctx: { vehicleId: string; year: number; settings: { bedLength: "5" | "6" | null; kdss: "yes" | "no" | null; tireSize: string | null } };
  installed: InstalledPart[];
  installedByVehicle: Record<string, InstalledPart[]>;
  documents: StoredDocument[];
  onInstall: (part: InstalledPart) => void;
  onRemove: (id: string) => void;
  affiliateConfig: AffiliateConfig;
}) {
  const [form, setForm] = useState(false);
  if (!product || !productVisible(product, ctx)) {
    return <p className="text-sm text-mute">That part is not in the catalog for this truck.</p>;
  }
  const current = installed.find((part) => part.productId === product.id);
  const paid = ownersPaid(installedByVehicle, product.id);
  const fits = fitsTruck(product, ctx);

  return (
    <div className="space-y-4">
      <div className="flex gap-3">
        <ProductPhoto product={product} />
        <div>
          <p className="text-xs text-brass">{product.brand}</p>
          <h2 className="text-xl text-white">{product.name}</h2>
          {fits ? <p className="mt-1 text-xs text-brass">Fits your truck</p> : null}
        </div>
      </div>
      <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
        <p className="text-sm text-white">{catalogPriceLabel(product)}</p>
        {product.priceNote ? <p className="mt-1 text-xs text-mute">{product.priceNote}</p> : null}
        <p className="mt-2 text-sm text-bone">
          {paid !== null ? `What owners paid: ${formatMoney(paid)} average` : `What owners paid: ${catalogPriceLabel(product)} typical range`}
        </p>
        {ratingLabel(product) ? <p className="mt-1 text-xs text-mute">{ratingLabel(product)}</p> : null}
        {product.ratingNote ? <p className="mt-1 text-xs text-mute">{product.ratingNote}</p> : null}
        {wheelFitLabel(product, ctx.vehicleId) ? <p className="mt-1 text-xs text-mute">{wheelFitLabel(product, ctx.vehicleId)}</p> : null}
        {product.category === "tires" ? (
          <p className="mt-1 text-xs text-mute">Sizes: {(product.tireSizes ?? []).join(", ")}</p>
        ) : null}
        {bedOrderNote(product, ctx.settings) ? <p className="mt-1 text-xs text-brass">{bedOrderNote(product, ctx.settings)}</p> : null}
      </div>
      <div>
        <p className="font-label text-xs tracking-[0.16em] text-brass uppercase">Review summary</p>
        <ul className="mt-2 space-y-1">
          {product.reviewSummary.map((line) => (
            <li key={line} className="text-sm text-white">
              {line}
            </li>
          ))}
        </ul>
      </div>
      <div>
        <p className="font-label text-xs tracking-[0.16em] text-brass uppercase">Fitment</p>
        <ul className="mt-2 space-y-1">
          {(product.id === "wh-scs-f5" && ctx.vehicleId === "tacoma"
            ? ["SCS F5 for this Tacoma is the 17x8.5 6x139.7 wheel with a -10 mm offset."]
            : product.fitmentNotes
          ).map((line) => (
            <li key={line} className="text-sm text-mute">
              {line}
            </li>
          ))}
          {product.kdss === "check" ? <li className="text-sm text-brass">Check KDSS before ordering.</li> : null}
        </ul>
      </div>
      {product.shopUrl ? (
        <div className="space-y-2">
          <AffiliateDisclosure
            show={displayedOfferIsAffiliate(product, affiliateConfig)}
            amazon={
              amazonAffiliateActive(affiliateConfig) &&
              visibleOffers(product, affiliateConfig).some((offer) => offer.seller === "Amazon")
            }
          />
          <div className="flex flex-wrap gap-2">
            {visibleOffers(product, affiliateConfig).map((offer) => (
              <SellerLink key={offer.id} product={product} offer={offer} placement="product" config={affiliateConfig} />
            ))}
          </div>
        </div>
      ) : (
        <p className="text-sm text-mute">No seller page is on file for this installed part.</p>
      )}
      {current ? (
        <button type="button" onClick={() => onRemove(current.id)} className="min-h-11 w-full rounded-full border border-white/30 text-sm text-white">
          Remove from installed
        </button>
      ) : form ? (
        <InstallForm
          product={product}
          documents={documents}
          onCancel={() => setForm(false)}
          onSave={(part) => {
            onInstall(part);
            setForm(false);
          }}
        />
      ) : (
        <button
          type="button"
          onClick={() => {
            const rocker = currentRocker(installed);
            if (product.category === "sliders" && rocker && rocker.productId !== product.id) {
              const ok = window.confirm(`Installing this replaces ${rocker.label}. Continue?`);
              if (!ok) return;
            }
            setForm(true);
          }}
          className="min-h-11 w-full rounded-full bg-brass text-sm font-medium text-ink"
        >
          Mark as installed
        </button>
      )}
    </div>
  );
}

function InstallForm({
  product,
  documents,
  onCancel,
  onSave,
}: {
  product: CatalogProduct;
  documents: StoredDocument[];
  onCancel: () => void;
  onSave: (part: InstalledPart) => void;
}) {
  const [date, setDate] = useState(todayIso());
  const [price, setPrice] = useState("");
  const [shop, setShop] = useState("");
  const [documentId, setDocumentId] = useState("");
  const [error, setError] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setError("Add the install date.");
      return;
    }
    const paid = price.trim() === "" ? null : Number(price);
    if (paid !== null && (!Number.isFinite(paid) || paid < 0)) {
      setError("Price paid needs to be a number.");
      return;
    }
    onSave({
      id: typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `part-${Date.now()}`,
      productId: product.id,
      label: productLabel(product),
      brand: product.brand,
      custom: false,
      installedOn: date,
      pricePaid: paid,
      shop: shop.trim(),
      documentId: documentId || null,
    });
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-2xl border border-white/15 bg-white/5 p-3" aria-label="Mark as installed">
      <p className="font-label text-xs tracking-[0.16em] text-brass uppercase">Mark as installed</p>
      <label className="block text-xs text-mute">
        Install date
        <input
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
          className="mt-1 min-h-11 w-full rounded-xl border border-white/25 bg-black/40 px-3 text-sm text-bone"
        />
      </label>
      <label className="block text-xs text-mute">
        Price paid
        <input
          inputMode="decimal"
          value={price}
          onChange={(event) => setPrice(event.target.value)}
          placeholder="0.00"
          className="mt-1 min-h-11 w-full rounded-xl border border-white/25 bg-black/40 px-3 text-sm text-bone"
        />
      </label>
      <label className="block text-xs text-mute">
        Shop (optional)
        <input
          value={shop}
          onChange={(event) => setShop(event.target.value)}
          className="mt-1 min-h-11 w-full rounded-xl border border-white/25 bg-black/40 px-3 text-sm text-bone"
        />
      </label>
      <label className="block text-xs text-mute">
        Shop document (optional)
        <select
          value={documentId}
          onChange={(event) => setDocumentId(event.target.value)}
          className="mt-1 min-h-11 w-full rounded-xl border border-white/25 bg-black/40 px-3 text-sm text-bone"
        >
          <option value="">No document</option>
          {documents.map((doc) => (
            <option key={doc.id} value={doc.id}>
              {kindLabel(doc.kind)} · {doc.shop}
            </option>
          ))}
        </select>
      </label>
      {documents.length === 0 ? <p className="text-xs text-mute">Upload a shop document from Maintenance if you want to link one.</p> : null}
      {error ? <p className="text-sm text-amber">{error}</p> : null}
      <div className="flex gap-2">
        <button type="submit" className="min-h-11 flex-1 rounded-full bg-brass text-sm font-medium text-ink">
          Save install
        </button>
        <button type="button" onClick={onCancel} className="min-h-11 rounded-full border border-white/30 px-4 text-sm text-white">
          Cancel
        </button>
      </div>
    </form>
  );
}

function InstalledList({
  parts,
  onRemove,
  onBrand,
  onOpen,
  onOpenProduct,
  compact = false,
}: {
  parts: InstalledPart[];
  onRemove: (id: string) => void;
  onBrand: (id: string, brand: string) => void;
  onOpen?: () => void;
  onOpenProduct?: (productId: string) => void;
  compact?: boolean;
}) {
  return (
    <div className="rounded-3xl border border-white/15 bg-black/35 p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="font-label text-xs tracking-[0.16em] text-brass uppercase">Installed on this build</p>
        {compact && onOpen ? (
          <button type="button" onClick={onOpen} className="text-sm text-brass">
            See all
          </button>
        ) : null}
      </div>
      {parts.length === 0 ? (
        <p className="text-sm text-mute">Nothing marked installed yet.</p>
      ) : (
        <ul className="space-y-2">
          {parts.map((part) => (
            <li key={part.id} className="flex items-start justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 p-3">
              <div className="min-w-0 flex-1">
                <button
                  type="button"
                  className="w-full text-left"
                  onClick={() => {
                    if (part.custom || part.productId.startsWith("custom-")) return;
                    onOpenProduct?.(part.productId);
                  }}
                >
                  <span className="block text-sm text-white">{part.label}</span>
                  <span className="block text-xs text-mute">
                    {part.installedOn ? `Installed ${part.installedOn}` : "On the truck"}
                    {part.pricePaid !== null ? ` · paid ${formatMoney(part.pricePaid)}` : ""}
                    {part.shop ? ` · ${part.shop}` : ""}
                  </span>
                </button>
                {part.custom || part.productId.startsWith("custom-") ? (
                  <label className="mt-2 block text-xs text-mute">
                    Brand
                    <input
                      value={part.brand}
                      onChange={(event) => onBrand(part.id, event.target.value)}
                      placeholder="Optional"
                      className="mt-1 min-h-11 w-full rounded-xl border border-white/25 bg-black/40 px-3 text-sm text-bone"
                    />
                  </label>
                ) : null}
              </div>
              <button type="button" onClick={() => onRemove(part.id)} className="min-h-11 shrink-0 text-sm text-mute">
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
