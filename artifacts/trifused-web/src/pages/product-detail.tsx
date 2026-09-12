import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { motion } from "framer-motion";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useCart } from "@/context/cart-context";
import { useToast } from "@/hooks/use-toast";
import { getProductShareDescription, shareProduct } from "@/lib/share-product";
import { SocialPreviewCard } from "@/components/ui/social-preview-card";
import { 
  Loader2, 
  ArrowLeft, 
  ShoppingCart, 
  Check, 
  Package, 
  Truck, 
  Shield, 
  Star,
  Zap,
  BarChart3,
  Sparkles,
  Share2
} from "lucide-react";

interface StripePrice {
  id: string;
  unit_amount: number;
  currency: string;
  recurring: { interval: string } | null;
  active: boolean;
  metadata: Record<string, string>;
}

interface StripeProduct {
  id: string;
  name: string;
  description: string;
  active: boolean;
  images: string[];
  metadata: Record<string, string>;
  prices: StripePrice[];
}

function getProductBrand(baseUrl: string) {
  let hostname = "";
  try {
    hostname = new URL(baseUrl).hostname.toLowerCase();
  } catch {
    hostname = typeof window !== "undefined" ? window.location.hostname.toLowerCase() : "";
  }
  const isVibe2A = hostname === "vibe2a.com" || hostname === "www.vibe2a.com";

  return {
    name: isVibe2A ? "Vibe2A" : "TriFused",
    fallbackImage: `${baseUrl}/${isVibe2A ? "vibe2a-og-image.jpg" : "opengraph.png"}`,
    favicon: `${baseUrl}/${isVibe2A ? "vibe2a-icon.png" : "favicon.png"}`,
  };
}

function formatPrice(amount: number, currency: string = "usd"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(amount / 100);
}

function useProductSocialMetadata(product: StripeProduct | undefined, baseUrl: string) {
  useEffect(() => {
    if (!product || !baseUrl) return;

    const url = `${baseUrl}/products/${encodeURIComponent(product.id)}`;
    const brand = getProductBrand(baseUrl);
    const title = `${product.name} | ${brand.name}`;
    const description = getProductShareDescription(product, brand.name);
    const image = product.images?.[0] || brand.fallbackImage;
    const managedElements: HTMLElement[] = [];
    const previousAttributes = new Map<HTMLElement, { name: string; value: string | null }>();
    const previousTitle = document.title;
    document.title = title;

    const setMeta = (attribute: "name" | "property", key: string, content: string) => {
      let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
      if (!element) {
        element = document.createElement("meta");
        element.setAttribute(attribute, key);
        element.dataset.productSocialMeta = "true";
        document.head.appendChild(element);
        managedElements.push(element);
      } else if (!previousAttributes.has(element)) {
        previousAttributes.set(element, { name: "content", value: element.getAttribute("content") });
      }
      element.setAttribute("content", content);
    };

    const setLink = (rel: string, href: string) => {
      let element = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
      if (!element) {
        element = document.createElement("link");
        element.setAttribute("rel", rel);
        element.dataset.productSocialMeta = "true";
        document.head.appendChild(element);
        managedElements.push(element);
      } else if (!previousAttributes.has(element)) {
        previousAttributes.set(element, { name: "href", value: element.getAttribute("href") });
      }
      element.setAttribute("href", href);
    };

    setMeta("description", "description", description);
    setMeta("property", "og:type", "product");
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", description);
    setMeta("property", "og:url", url);
    setMeta("property", "og:image", image);
    setMeta("property", "og:site_name", brand.name);
    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "twitter:title", title);
    setMeta("name", "twitter:description", description);
    setMeta("name", "twitter:image", image);
    setLink("canonical", url);

    return () => {
      document.title = previousTitle;
      managedElements.forEach((element) => element.remove());
      previousAttributes.forEach(({ name, value }, element) => {
        if (value === null) {
          element.removeAttribute(name);
        } else {
          element.setAttribute(name, value);
        }
      });
    };
  }, [baseUrl, product]);
}

function generateProductJsonLd(product: StripeProduct, baseUrl: string) {
  const price = product.prices[0];
  const isPhysical = product.metadata?.type === "physical";
  const isSubscription = !!price?.recurring;
  const brand = getProductBrand(baseUrl);
  
  const jsonLd: Record<string, any> = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${baseUrl}/products/${product.id}`,
    name: product.name,
    description: product.description || `Premium service from ${brand.name}`,
    url: `${baseUrl}/products/${product.id}`,
    image: product.images?.length > 0 ? product.images : [brand.fallbackImage],
    brand: {
      "@type": "Brand",
      name: brand.name,
      logo: brand.favicon,
    },
    sku: product.id,
    mpn: product.id,
    productID: product.id,
    category: product.metadata?.category || (isPhysical ? "Physical Product" : "Software/Digital Service"),
    
    aggregateRating: product.metadata?.rating ? {
      "@type": "AggregateRating",
      ratingValue: product.metadata.rating,
      reviewCount: product.metadata.reviewCount || "10",
      bestRating: "5",
      worstRating: "1",
    } : undefined,
  };

  if (price) {
    jsonLd.offers = {
      "@type": "Offer",
      "@id": `${baseUrl}/products/${product.id}#offer`,
      url: `${baseUrl}/products/${product.id}`,
      price: (price.unit_amount / 100).toFixed(2),
      priceCurrency: price.currency.toUpperCase(),
      availability: "https://schema.org/InStock",
      itemCondition: product.metadata?.condition === "used" 
        ? "https://schema.org/UsedCondition" 
        : "https://schema.org/NewCondition",
      seller: {
        "@type": "Organization",
        name: brand.name,
        url: baseUrl,
      },
      priceValidUntil: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    };

    if (product.metadata?.salePrice) {
      jsonLd.offers.priceSpecification = {
        "@type": "PriceSpecification",
        price: (price.unit_amount / 100).toFixed(2),
        priceCurrency: price.currency.toUpperCase(),
      };
    }

    if (isSubscription && price.recurring) {
      jsonLd.offers.priceSpecification = {
        "@type": "UnitPriceSpecification",
        price: (price.unit_amount / 100).toFixed(2),
        priceCurrency: price.currency.toUpperCase(),
        billingDuration: price.recurring.interval === "month" ? "P1M" : "P1Y",
        billingIncrement: 1,
      };
    }
  }

  if (isPhysical) {
    if (product.metadata?.weight) {
      jsonLd.weight = {
        "@type": "QuantitativeValue",
        value: product.metadata.weight,
        unitCode: product.metadata.weightUnit || "LBR",
      };
    }
    
    if (product.metadata?.gtin) {
      jsonLd.gtin = product.metadata.gtin;
      jsonLd.gtin13 = product.metadata.gtin;
    }

    if (product.metadata?.shippingWeight) {
      jsonLd.offers.shippingDetails = {
        "@type": "OfferShippingDetails",
        shippingRate: {
          "@type": "MonetaryAmount",
          value: product.metadata.shippingCost || "0",
          currency: price?.currency?.toUpperCase() || "USD",
        },
        shippingDestination: {
          "@type": "DefinedRegion",
          addressCountry: product.metadata.shipsTo || "US",
        },
        deliveryTime: {
          "@type": "ShippingDeliveryTime",
          handlingTime: {
            "@type": "QuantitativeValue",
            minValue: 1,
            maxValue: 3,
            unitCode: "DAY",
          },
          transitTime: {
            "@type": "QuantitativeValue",
            minValue: parseInt(product.metadata.minDeliveryDays || "3"),
            maxValue: parseInt(product.metadata.maxDeliveryDays || "7"),
            unitCode: "DAY",
          },
        },
      };
    }

    if (product.metadata?.width && product.metadata?.height && product.metadata?.depth) {
      jsonLd.depth = { "@type": "QuantitativeValue", value: product.metadata.depth, unitCode: "INH" };
      jsonLd.width = { "@type": "QuantitativeValue", value: product.metadata.width, unitCode: "INH" };
      jsonLd.height = { "@type": "QuantitativeValue", value: product.metadata.height, unitCode: "INH" };
    }
  }

  if (product.metadata?.color) {
    jsonLd.color = product.metadata.color;
  }

  if (product.metadata?.material) {
    jsonLd.material = product.metadata.material;
  }

  return jsonLd;
}

function getProductIcon(name: string) {
  const lowerName = name.toLowerCase();
  if (lowerName.includes("call pack")) return <Package className="w-16 h-16 text-orange-400" />;
  if (lowerName.includes("report card")) return <BarChart3 className="w-16 h-16 text-cyan-400" />;
  if (lowerName.includes("api")) return <Zap className="w-16 h-16 text-yellow-400" />;
  if (lowerName.includes("report") || lowerName.includes("ai")) return <Sparkles className="w-16 h-16 text-purple-400" />;
  return <ShoppingCart className="w-16 h-16 text-green-400" />;
}

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const { addItem, setSubscription, selectedSubscription } = useCart();
  const { toast } = useToast();

  const { data: products, isLoading, error } = useQuery<StripeProduct[]>({
    queryKey: ["/api/stripe/products"],
    queryFn: async () => {
      const res = await fetch("/api/stripe/products");
      if (!res.ok) throw new Error("Failed to fetch products");
      const body = await res.json();
      return Array.isArray(body) ? body : body.data;
    },
  });

  const product = products?.find(p => p.id === params.id);
  const baseUrl = typeof window !== "undefined" ? window.location.origin : "";
  const brand = getProductBrand(baseUrl);
  useProductSocialMetadata(product, baseUrl);

  const handleAddToCart = () => {
    if (!product || !product.prices[0]) return;
    
    const price = product.prices[0];
    const isSubscription = !!price.recurring;

    const cartItem = {
      priceId: price.id,
      productId: product.id,
      productName: product.name,
      unitAmount: price.unit_amount,
      currency: price.currency,
      type: isSubscription ? "subscription" as const : "one_time" as const,
      quantity: 1,
      recurring: price.recurring || undefined,
    };

    if (isSubscription) {
      setSubscription(cartItem);
      toast({
        title: "Subscription Selected",
        description: `${product.name} has been selected`,
      });
    } else {
      addItem(cartItem);
      toast({
        title: "Added to Cart",
        description: `${product.name} has been added to your cart`,
      });
    }
  };

  const handleShare = async () => {
    if (!product) return;

    try {
      const result = await shareProduct(product, brand.name);
      if (result === "copied") {
        toast({
          title: "Product link copied",
          description: "The direct link is ready to share.",
        });
      }
    } catch {
      toast({
        title: "Could not share product",
        description: "Please try again.",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <span className="ml-3 text-muted-foreground">Loading product...</span>
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Navbar />
        <main className="flex-1 flex flex-col items-center justify-center">
          <p className="text-red-400 mb-4">Product not found</p>
          <Link href="/products">
            <Button variant="outline">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Products
            </Button>
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const price = product.prices[0];
  const isSubscription = !!price?.recurring;
  const isPhysical = product.metadata?.type === "physical";
  const isSelected = selectedSubscription?.productId === product.id;
  const features = product.metadata?.features?.split(",") || [];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(generateProductJsonLd(product, baseUrl)),
        }}
      />

      <main className="flex-1 container mx-auto px-4 py-12">
        <Link href="/products">
          <Button variant="ghost" className="mb-8" data-testid="btn-back-products">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Products
          </Button>
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="glass-panel rounded-2xl p-8 flex items-center justify-center min-h-[400px]">
              {product.images?.[0] ? (
                <img
                  src={product.images[0]}
                  alt={product.name}
                  className="max-w-full max-h-[400px] object-contain rounded-lg"
                  data-testid="product-image"
                />
              ) : (
                <div className="p-8 rounded-2xl bg-white/5">
                  {getProductIcon(product.name)}
                </div>
              )}
            </div>

            {product.images && product.images.length > 1 && (
              <div className="flex gap-4 mt-4 overflow-x-auto pb-2">
                {product.images.map((img, idx) => (
                  <img
                    key={idx}
                    src={img}
                    alt={`${product.name} - Image ${idx + 1}`}
                    className="w-20 h-20 object-cover rounded-lg border-2 border-white/10 hover:border-primary/50 transition-colors cursor-pointer"
                  />
                ))}
              </div>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="space-y-6"
          >
            <div>
              <div className="flex flex-wrap gap-2 mb-4">
                {isPhysical && (
                  <Badge className="bg-orange-500/20 text-orange-400 border-orange-400/50">
                    <Package className="w-3 h-3 mr-1" />
                    Physical Product
                  </Badge>
                )}
                {isSubscription ? (
                  <Badge className="bg-cyan-500/20 text-cyan-400 border-cyan-400/50">
                    Subscription
                  </Badge>
                ) : (
                  <Badge className="bg-green-500/20 text-green-400 border-green-400/50">
                    One-time Purchase
                  </Badge>
                )}
                <Badge className="bg-blue-500/20 text-blue-400 border-blue-400/50">
                  <Check className="w-3 h-3 mr-1" />
                  In Stock
                </Badge>
              </div>

              <div className="flex items-start justify-between gap-4 mb-4">
                <h1 className="text-3xl md:text-4xl font-bold text-white" data-testid="product-title">
                  {product.name}
                </h1>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={handleShare}
                  aria-label={`Share ${product.name}`}
                  title="Share product"
                  data-testid="btn-share-product"
                  className="shrink-0"
                >
                  <Share2 className="w-5 h-5" />
                </Button>
              </div>
              
              <p className="text-lg text-muted-foreground" data-testid="product-description">
                {product.description || `Premium service from ${brand.name}`}
              </p>
            </div>

            {price && (
              <div className="glass-panel rounded-xl p-6">
                <div className="flex items-baseline gap-2 mb-2">
                  <span className="text-4xl font-bold text-white" data-testid="product-price">
                    {formatPrice(price.unit_amount, price.currency)}
                  </span>
                  {isSubscription && price.recurring && (
                    <span className="text-xl text-muted-foreground">/{price.recurring.interval}</span>
                  )}
                </div>
                
                {product.metadata?.originalPrice && (
                  <p className="text-muted-foreground line-through">
                    Was {formatPrice(parseInt(product.metadata.originalPrice), price.currency)}
                  </p>
                )}

                <Button 
                  size="lg" 
                  className={`w-full mt-4 ${isSelected ? 'bg-primary' : ''}`}
                  onClick={handleAddToCart}
                  data-testid="btn-add-to-cart"
                >
                  {isSubscription ? (
                    isSelected ? (
                      <>
                        <Check className="w-5 h-5 mr-2" />
                        Selected
                      </>
                    ) : (
                      "Select Plan"
                    )
                  ) : (
                    <>
                      <ShoppingCart className="w-5 h-5 mr-2" />
                      Add to Cart
                    </>
                  )}
                </Button>
              </div>
            )}

            {features.length > 0 && (
              <Card className="glass-panel border-white/10">
                <CardContent className="pt-6">
                  <h3 className="text-lg font-semibold text-white mb-4">What's Included</h3>
                  <ul className="space-y-3">
                    {features.map((feature, idx) => (
                      <li key={idx} className="flex items-start gap-3">
                        <Check className="w-5 h-5 text-green-400 mt-0.5 flex-shrink-0" />
                        <span className="text-muted-foreground">{feature.trim()}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {isPhysical && (
                <div className="glass-panel rounded-lg p-4 text-center">
                  <Truck className="w-6 h-6 text-cyan-400 mx-auto mb-2" />
                  <p className="text-sm text-white font-medium">Free Shipping</p>
                  <p className="text-xs text-muted-foreground">
                    {product.metadata?.minDeliveryDays || "3"}-{product.metadata?.maxDeliveryDays || "7"} business days
                  </p>
                </div>
              )}
              <div className="glass-panel rounded-lg p-4 text-center">
                <Shield className="w-6 h-6 text-green-400 mx-auto mb-2" />
                <p className="text-sm text-white font-medium">Secure Checkout</p>
                <p className="text-xs text-muted-foreground">Powered by Stripe</p>
              </div>
              <div className="glass-panel rounded-lg p-4 text-center">
                <Star className="w-6 h-6 text-yellow-400 mx-auto mb-2" />
                <p className="text-sm text-white font-medium">Premium Support</p>
                <p className="text-xs text-muted-foreground">24/7 assistance</p>
              </div>
            </div>

            {isPhysical && (
              <div className="glass-panel rounded-lg p-4">
                <h3 className="text-sm font-semibold text-white mb-3">Product Details</h3>
                <dl className="grid grid-cols-2 gap-2 text-sm">
                  {product.metadata?.weight && (
                    <>
                      <dt className="text-muted-foreground">Weight:</dt>
                      <dd className="text-white">{product.metadata.weight} {product.metadata.weightUnit || "lbs"}</dd>
                    </>
                  )}
                  {product.metadata?.dimensions && (
                    <>
                      <dt className="text-muted-foreground">Dimensions:</dt>
                      <dd className="text-white">{product.metadata.dimensions}</dd>
                    </>
                  )}
                  {product.metadata?.material && (
                    <>
                      <dt className="text-muted-foreground">Material:</dt>
                      <dd className="text-white">{product.metadata.material}</dd>
                    </>
                  )}
                  {product.metadata?.color && (
                    <>
                      <dt className="text-muted-foreground">Color:</dt>
                      <dd className="text-white">{product.metadata.color}</dd>
                    </>
                  )}
                  <dt className="text-muted-foreground">SKU:</dt>
                  <dd className="text-white font-mono text-xs">{product.id}</dd>
                  <dt className="text-muted-foreground">Condition:</dt>
                  <dd className="text-white">{product.metadata?.condition === "used" ? "Used" : "New"}</dd>
                </dl>
              </div>
            )}
          </motion.div>
        </div>

        <section className="mt-14 pt-10 border-t border-white/10" aria-labelledby="share-preview-title">
          <div className="text-center mb-6">
            <p className="text-sm uppercase tracking-[0.2em] text-cyan-400 mb-2">Share this product</p>
            <h2 id="share-preview-title" className="text-2xl font-bold text-white">Social preview</h2>
            <p className="text-muted-foreground mt-2">
              This is how the product link appears when shared on social platforms.
            </p>
          </div>
          <SocialPreviewCard
            url={`${baseUrl}/products/${encodeURIComponent(product.id)}`}
            ogTitle={product.name}
            ogDescription={getProductShareDescription(product, brand.name)}
            ogImage={product.images?.[0] || brand.fallbackImage}
            ogSiteName={brand.name}
            favicon={brand.favicon}
          />
        </section>
      </main>

      <Footer />
    </div>
  );
}
