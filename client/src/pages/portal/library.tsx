import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useLocation, useSearch } from "wouter";
import { useEffect } from "react";
import {
  BookOpen,
  Download,
  FileText,
  Clock,
  CheckCircle2,
  Loader2,
  ShoppingBag,
  Sparkles,
  ArrowLeft,
  LogOut,
} from "lucide-react";
import { format } from "date-fns";
import { TermsModal } from "@/components/terms-modal";

interface ProductPurchase {
  purchase: {
    id: string;
    purchasedAt: string;
    status: string;
  };
  product: {
    id: string;
    name: string;
    slug: string;
    description: string;
    coverImageUrl: string | null;
    productType: string;
  } | null;
  latestVersion: {
    id: string;
    versionNumber: string;
    releaseNotes: string | null;
    publishedAt: string | null;
  } | null;
  downloadCount: number;
}

export default function LibraryPage() {
  const { user, isLoading: authLoading, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const searchParams = useSearch();

  const { data: purchases, isLoading, refetch } = useQuery<ProductPurchase[]>({
    queryKey: ["/api/library/my-products"],
    queryFn: async () => {
      const res = await fetch("/api/library/my-products", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch products");
      return res.json();
    },
    enabled: isAuthenticated,
  });

  const downloadMutation = useMutation({
    mutationFn: async ({ purchaseId, productName }: { purchaseId: string; productName: string }) => {
      const res = await fetch(`/api/library/download/${purchaseId}`, {
        credentials: "include",
      });
      if (!res.ok) {
        const contentType = res.headers.get("content-type") || "";
        if (contentType.includes("application/json")) {
          const error = await res.json();
          throw new Error(error.error || "Download failed");
        }
        throw new Error("Download failed");
      }
      
      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("application/pdf")) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const contentDisposition = res.headers.get("content-disposition") || "";
        const filenameMatch = contentDisposition.match(/filename="?([^";\n]+)"?/);
        const filename = filenameMatch ? filenameMatch[1] : `${productName}.pdf`;
        
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        return { success: true, filename };
      }
      
      throw new Error("Unexpected response type");
    },
    onSuccess: (data) => {
      toast({
        title: "Download Started",
        description: `Your PDF is downloading: ${data.filename}`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Download Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    const params = new URLSearchParams(searchParams);
    const purchased = params.get("purchased");
    if (purchased) {
      toast({
        title: "Purchase Complete!",
        description: "Your digital product is now available in your library.",
      });
      refetch();
      window.history.replaceState({}, "", "/portal/library");
    }
  }, [searchParams, toast, refetch]);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      setLocation("/portal");
    }
  }, [authLoading, isAuthenticated, setLocation]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const getProductIcon = (type: string) => {
    switch (type) {
      case "guide":
        return <BookOpen className="w-6 h-6 text-cyan-400" />;
      case "manual":
        return <FileText className="w-6 h-6 text-purple-400" />;
      case "ebook":
        return <BookOpen className="w-6 h-6 text-green-400" />;
      case "template":
        return <Sparkles className="w-6 h-6 text-yellow-400" />;
      default:
        return <FileText className="w-6 h-6 text-cyan-400" />;
    }
  };

  const needsTermsAcceptance = user && !user.termsVersion;

  return (
    <div className="min-h-screen bg-background">
      <TermsModal isOpen={needsTermsAcceptance || false} userTermsVersion={user?.termsVersion} />
      
      <header className="border-b border-white/10 bg-black/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setLocation("/portal/dashboard")}
              className="text-gray-400 hover:text-white"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Dashboard
            </Button>
            <h1 className="text-xl font-bold text-white">My Library</h1>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-400">{user?.email}</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => window.location.href = "/api/logout"}
              className="text-gray-400 hover:text-white"
            >
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="space-y-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-white" data-testid="library-title">
                Digital Products
              </h2>
              <p className="text-gray-400 mt-1">
                Access your purchased guides, manuals, and resources
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => setLocation("/store")}
              className="border-primary/50 hover:bg-primary/10"
              data-testid="button-browse-store"
            >
              <ShoppingBag className="w-4 h-4 mr-2" />
              Browse Store
            </Button>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : !purchases || purchases.length === 0 ? (
            <Card className="glass-panel border-white/10">
              <CardContent className="flex flex-col items-center justify-center py-16">
                <BookOpen className="w-16 h-16 text-gray-500 mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">
                  Your library is empty
                </h3>
                <p className="text-gray-400 text-center max-w-md mb-6">
                  You haven't purchased any digital products yet. Browse our store
                  to find AI guides, training manuals, and more.
                </p>
                <Button
                  onClick={() => setLocation("/store")}
                  className="bg-primary hover:bg-primary/80"
                  data-testid="button-start-browsing"
                >
                  Start Browsing
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {purchases.map((item) => (
                <motion.div
                  key={item.purchase.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.2 }}
                >
                  <Card
                    className="glass-panel border-white/10 hover:border-primary/30 transition-all h-full flex flex-col"
                    data-testid={`library-item-${item.product?.id}`}
                  >
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="p-2 rounded-lg bg-white/5">
                          {getProductIcon(item.product?.productType || "guide")}
                        </div>
                        <Badge
                          variant="outline"
                          className="text-green-400 border-green-400/50"
                        >
                          <CheckCircle2 className="w-3 h-3 mr-1" />
                          Owned
                        </Badge>
                      </div>
                      <CardTitle className="text-white mt-3">
                        {item.product?.name || "Unknown Product"}
                      </CardTitle>
                      <CardDescription className="text-gray-400">
                        {item.product?.description?.substring(0, 100) || ""}
                        {(item.product?.description?.length || 0) > 100 ? "..." : ""}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex-1 flex flex-col justify-between">
                      <div className="space-y-3">
                        {item.latestVersion && (
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-gray-500">Latest Version</span>
                            <Badge variant="secondary" className="bg-white/5">
                              v{item.latestVersion.versionNumber}
                            </Badge>
                          </div>
                        )}
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-gray-500">Purchased</span>
                          <span className="text-gray-300">
                            {format(new Date(item.purchase.purchasedAt), "MMM d, yyyy")}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-gray-500">Downloads</span>
                          <span className="text-gray-300">{item.downloadCount}</span>
                        </div>
                      </div>
                      <div className="mt-6 space-y-2">
                        <Button
                          className="w-full bg-primary hover:bg-primary/80"
                          onClick={() => downloadMutation.mutate({ purchaseId: item.purchase.id, productName: item.product?.name || "document" })}
                          disabled={downloadMutation.isPending || !item.latestVersion}
                          data-testid={`button-download-${item.product?.id}`}
                        >
                          {downloadMutation.isPending ? (
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          ) : (
                            <Download className="w-4 h-4 mr-2" />
                          )}
                          {item.latestVersion
                            ? `Download v${item.latestVersion.versionNumber}`
                            : "No Version Available"}
                        </Button>
                        {item.latestVersion?.releaseNotes && (
                          <p className="text-xs text-gray-500 text-center">
                            <Clock className="w-3 h-3 inline mr-1" />
                            {item.latestVersion.releaseNotes.substring(0, 50)}...
                          </p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}

          <Card className="glass-panel border-white/10 mt-8">
            <CardHeader>
              <CardTitle className="text-white text-lg">About Your Library</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-gray-400 space-y-2">
              <p>
                <CheckCircle2 className="w-4 h-4 inline mr-2 text-green-400" />
                <strong>Lifetime Access:</strong> All purchases include lifetime access to updates.
              </p>
              <p>
                <Download className="w-4 h-4 inline mr-2 text-cyan-400" />
                <strong>Fingerprinted PDFs:</strong> Each download is uniquely watermarked for your account.
              </p>
              <p>
                <Sparkles className="w-4 h-4 inline mr-2 text-purple-400" />
                <strong>Auto Updates:</strong> You'll automatically receive the latest version with each download.
              </p>
            </CardContent>
          </Card>
        </motion.div>
      </main>
    </div>
  );
}
