import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { shareProduct } from "@/lib/share-product";
import { Loader2, Package, Zap, BarChart3, Sparkles, ShoppingCart, ArrowRight, Share2 } from "lucide-react";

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

function formatPrice(amount: number, currency: string = "usd"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(amount / 100);
}

function getProductIcon(name: string) {
  const lowerName = name.toLowerCase();
  if (lowerName.includes("call pack")) return <Package className="w-8 h-8 text-orange-400" />;
  if (lowerName.includes("report card")) return <BarChart3 className="w-8 h-8 text-cyan-400" />;
  if (lowerName.includes("api")) return <Zap className="w-8 h-8 text-yellow-400" />;
  if (lowerName.includes("report") || lowerName.includes("ai")) return <Sparkles className="w-8 h-8 text-purple-400" />;
  return <ShoppingCart className="w-8 h-8 text-green-400" />;
}

function generateProductListJsonLd(products: StripeProduct[], baseUrl: string) {
  const itemList = products.map((product, index) => {
    const price = product.prices[0];
    const isPhysical = product.metadata?.type === "physical";
    
    return {
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "Product",
        "@id": `${baseUrl}/products/${product.id}`,
        name: product.name,
        description: product.description || "Premium service from TriFused",
        url: `${baseUrl}/products/${product.id}`,
        image: product.images?.length > 0 ? product.images : [`${baseUrl}/opengraph.png`],
        brand: {
          "@type": "Brand",
          name: "TriFused",
        },
        sku: product.id,
        mpn: product.id,
        productID: product.id,
        category: product.metadata?.category || (isPhysical ? "Physical Product" : "Software/Digital Service"),
        gtin: product.metadata?.gtin || undefined,
        offers: price ? {
          "@type": "Offer",
          price: (price.unit_amount / 100).toFixed(2),
          priceCurrency: price.currency.toUpperCase(),
          availability: "https://schema.org/InStock",
          itemCondition: product.metadata?.condition === "used" 
            ? "https://schema.org/UsedCondition" 
            : "https://schema.org/NewCondition",
          seller: {
            "@type": "Organization",
            name: "TriFused",
            url: baseUrl,
          },
        } : undefined,
      },
    };
  });

  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: itemList,
  };
}

export default function ProductsPage() {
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

  const baseUrl = typeof window !== "undefined" ? window.location.origin : "";

  const handleShare = async (product: StripeProduct) => {
    try {
      const result = await shareProduct(product);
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

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      
      {products && products.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(generateProductListJsonLd(products, baseUrl)),
          }}
        />
      )}

      <main className="flex-1 container mx-auto px-4 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-12"
        >
          <h1 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-primary via-purple-400 to-cyan-400 bg-clip-text text-transparent">
            Our Products
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Premium tools and services to help you analyze, optimize, and grow your online presence
          </p>
        </motion.div>

        {isLoading && (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <span className="ml-3 text-muted-foreground">Loading products...</span>
          </div>
        )}

        {error && (
          <div className="text-center py-20">
            <p className="text-red-400">Failed to load products. Please try again later.</p>
          </div>
        )}

        {products && products.length === 0 && (
          <div className="text-center py-20">
            <p className="text-muted-foreground">No products available at this time.</p>
          </div>
        )}

        {products && products.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product, index) => {
              const price = product.prices[0];
              const isSubscription = !!price?.recurring;
              const isPhysical = product.metadata?.type === "physical";

              return (
                <motion.div
                  key={product.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.1 }}
                >
                  <Card 
                    className="glass-panel border-white/10 hover:border-primary/50 transition-all duration-300 h-full flex flex-col"
                    data-testid={`product-listing-${product.id}`}
                  >
                    <CardHeader>
                      <div className="flex items-center justify-between mb-4">
                        <div className="p-3 rounded-xl bg-white/5">
                          {product.images?.[0] ? (
                            <img 
                              src={product.images[0]} 
                              alt={product.name}
                              className="w-12 h-12 object-cover rounded-lg"
                            />
                          ) : (
                            getProductIcon(product.name)
                          )}
                        </div>
                        <div className="flex gap-2">
                          {isPhysical && (
                            <Badge variant="outline" className="text-orange-400 border-orange-400/50">
                              Physical
                            </Badge>
                          )}
                          {isSubscription ? (
                            <Badge variant="outline" className="text-cyan-400 border-cyan-400/50">
                              Subscription
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-green-400 border-green-400/50">
                              One-time
                            </Badge>
                          )}
                        </div>
                      </div>
                      <CardTitle className="text-white text-xl">{product.name}</CardTitle>
                      <CardDescription className="text-muted-foreground line-clamp-2">
                        {product.description || "Premium feature access"}
                      </CardDescription>
                    </CardHeader>
                    
                    <CardContent className="flex-1">
                      {price && (
                        <div className="flex items-baseline gap-1 mb-4">
                          <span className="text-3xl font-bold text-white">
                            {formatPrice(price.unit_amount, price.currency)}
                          </span>
                          {isSubscription && price.recurring && (
                            <span className="text-muted-foreground">/{price.recurring.interval}</span>
                          )}
                        </div>
                      )}
                      
                      {product.metadata?.features && (
                        <ul className="space-y-2">
                          {product.metadata.features.split(",").slice(0, 3).map((feature, i) => (
                            <li key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                              <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                              {feature.trim()}
                            </li>
                          ))}
                        </ul>
                      )}
                    </CardContent>

                    <CardFooter className="gap-2">
                      <Link href={`/products/${product.id}`} className="flex-1">
                        <Button className="w-full group" variant="outline" data-testid={`btn-view-${product.id}`}>
                          View Details
                          <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                        </Button>
                      </Link>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => handleShare(product)}
                        aria-label={`Share ${product.name}`}
                        title="Share product"
                        data-testid={`btn-share-${product.id}`}
                        className="shrink-0"
                      >
                        <Share2 className="w-4 h-4" />
                      </Button>
                    </CardFooter>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
