export type ShareProductResult = "shared" | "copied" | "cancelled";

interface ShareableProduct {
  id: string;
  name: string;
  description?: string;
}

export async function shareProduct(product: ShareableProduct): Promise<ShareProductResult> {
  const url = new URL(`/products/${encodeURIComponent(product.id)}`, window.location.origin).toString();
  const shareData = {
    title: product.name,
    text: product.description || `View ${product.name} from TriFused`,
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