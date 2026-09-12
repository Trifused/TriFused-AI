export type ShareProductResult = "shared" | "copied" | "cancelled";

interface ShareableProduct {
  id: string;
  name: string;
  description?: string;
  prices?: Array<{
    unit_amount: number;
    currency: string;
    recurring?: { interval: string } | null;
  }>;
}

export function getProductShareDescription(
  product: ShareableProduct,
  brandName = "TriFused",
): string {
  const description = product.description || `View ${product.name} from ${brandName}`;
  const price = product.prices?.[0];

  if (!price) return description;

  const formattedPrice = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: price.currency.toUpperCase(),
  }).format(price.unit_amount / 100);
  const cadence = price.recurring ? `/${price.recurring.interval}` : "";

  return `${description} · ${formattedPrice}${cadence}`;
}

export async function shareProduct(
  product: ShareableProduct,
  brandName = "TriFused",
): Promise<ShareProductResult> {
  const url = new URL(`/products/${encodeURIComponent(product.id)}`, window.location.origin).toString();
  const shareData = {
    title: product.name,
    text: getProductShareDescription(product, brandName),
    url,
  };

  if (navigator.share) {
    try {
      await navigator.share(shareData);
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return "cancelled";
      }
    }
  }

  await navigator.clipboard.writeText(url);
  return "copied";
}