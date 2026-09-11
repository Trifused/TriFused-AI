import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Tag, 
  Plus, 
  Ban, 
  Calendar, 
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  DollarSign,
  Percent,
  AlertTriangle,
  RefreshCw
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

interface PromotionCode {
  id: string;
  code: string;
  active: boolean;
  timesRedeemed: number;
  maxRedemptions: number | null;
  expiresAt: number | null;
  restrictions: {
    first_time_transaction?: boolean;
    minimum_amount?: number;
    minimum_amount_currency?: string;
  };
  created: number;
}

interface Discount {
  id: string;
  name: string | null;
  valid: boolean;
  percentOff: number | null;
  amountOff: number | null;
  currency: string | null;
  duration: 'once' | 'forever' | 'repeating';
  durationInMonths: number | null;
  maxRedemptions: number | null;
  timesRedeemed: number;
  redeemBy: number | null;
  created: number;
  promotionCodes: PromotionCode[];
}

interface CreateDiscountPayload {
  name: string;
  code: string;
  discountType: 'percent' | 'amount';
  percentOff?: number;
  amountOff?: number;
  currency?: 'usd';
  duration: 'once' | 'forever' | 'repeating';
  durationInMonths?: number;
  maxRedemptions?: number;
  expiresAt?: number;
  firstTimeTransaction: boolean;
  minimumAmount?: number;
  operationId: string;
}

const PENDING_DISCOUNT_KEY = "trifused:pending-discount-create";

function readPendingDiscount(): CreateDiscountPayload | null {
  try {
    const value = sessionStorage.getItem(PENDING_DISCOUNT_KEY);
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

function unixSecondsToLocalInput(value: number): string {
  const date = new Date(value * 1000);
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 16);
}

export function CouponManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const initialPending = readPendingDiscount();
  
  const [showCreateDialog, setShowCreateForm] = useState(false);
  const [codeToDeactivate, setCodeToDeactivate] = useState<PromotionCode | null>(null);
  const [operationId, setOperationId] = useState(() => initialPending?.operationId || crypto.randomUUID());

  // Form state
  const [name, setName] = useState(initialPending?.name || "");
  const [code, setCode] = useState(initialPending?.code || "");
  const [discountType, setDiscountType] = useState<'percent' | 'amount'>(initialPending?.discountType || 'percent');
  const [discountValue, setDiscountValue] = useState(() => initialPending
    ? String(initialPending.discountType === 'percent' ? initialPending.percentOff || "" : (initialPending.amountOff || 0) / 100)
    : "");
  const [currency, setCurrency] = useState("usd");
  const [duration, setDuration] = useState<'once' | 'forever' | 'repeating'>(initialPending?.duration || 'once');
  const [durationInMonths, setDurationInMonths] = useState(initialPending?.durationInMonths ? String(initialPending.durationInMonths) : "");
  const [maxRedemptions, setMaxRedemptions] = useState(initialPending?.maxRedemptions ? String(initialPending.maxRedemptions) : "");
  const [expiresAt, setExpiresAt] = useState(initialPending?.expiresAt
    ? unixSecondsToLocalInput(initialPending.expiresAt)
    : "");
  const [firstTimeTransaction, setFirstTimeTransaction] = useState(initialPending?.firstTimeTransaction || false);
  const [minimumAmount, setMinimumAmount] = useState(initialPending?.minimumAmount ? String(initialPending.minimumAmount / 100) : "");

  const formatCurrency = (amountInCents: number, currencyCode: string = 'usd') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currencyCode.toUpperCase(),
    }).format(amountInCents / 100);
  };

  const { data, isLoading, isError, error, refetch } = useQuery<{ data: Discount[] }>({
    queryKey: ["admin-stripe-discounts"],
    queryFn: async () => {
      const response = await fetch("/api/admin/stripe/discounts", { credentials: "include" });
      if (!response.ok) throw new Error("Failed to fetch discounts");
      return response.json();
    },
  });

  const createDiscountMutation = useMutation({
    mutationFn: async (payload: CreateDiscountPayload) => {
      sessionStorage.setItem(PENDING_DISCOUNT_KEY, JSON.stringify(payload));
      try {
        const response = await fetch("/api/admin/stripe/discounts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(payload),
        });
        if (!response.ok) {
          const details = await response.json();
          const requestError = Object.assign(
            new Error(details.error || "Failed to create discount"),
            { ...details, retryable: details.retryable === true },
          );
          throw requestError;
        }
        return response.json();
      } catch (error: any) {
        if (error.retryable === undefined) error.retryable = true;
        throw error;
      }
    },
    onSuccess: () => {
      toast({ title: "Discount Created", description: "The promotional code is now active." });
      queryClient.invalidateQueries({ queryKey: ["admin-stripe-discounts"] });
      resetForm();
      setShowCreateForm(false);
    },
    onError: (err: any) => {
      if (!err.retryable) {
        sessionStorage.removeItem(PENDING_DISCOUNT_KEY);
        setOperationId(crypto.randomUUID());
      }
      const cleanupMessage = err.cleanupRequired && err.couponId
        ? ` Coupon ${err.couponId} must be removed in the Stripe Dashboard.`
        : "";
      toast({
        title: err.retryable ? "Stripe Confirmation Pending" : "Creation Failed",
        description: `${err.message}${cleanupMessage}${err.retryable ? " Submit again without changing the form to retry safely." : ""}`,
        variant: "destructive",
      });
    }
  });

  const deactivateCodeMutation = useMutation({
    mutationFn: async (promotionCodeId: string) => {
      const response = await fetch(`/api/admin/stripe/promotion-codes/${promotionCodeId}/deactivate`, {
        method: "POST",
        credentials: "include",
      });
      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || "Failed to deactivate code");
      }
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Code Deactivated", description: "The promotional code can no longer be used." });
      queryClient.invalidateQueries({ queryKey: ["admin-stripe-discounts"] });
      setCodeToDeactivate(null);
    },
    onError: (err: any) => {
      toast({ title: "Deactivation Failed", description: err.message, variant: "destructive" });
    }
  });

  const resetForm = () => {
    sessionStorage.removeItem(PENDING_DISCOUNT_KEY);
    setName("");
    setCode("");
    setDiscountType('percent');
    setDiscountValue("");
    setCurrency("usd");
    setDuration('once');
    setDurationInMonths("");
    setMaxRedemptions("");
    setExpiresAt("");
    setFirstTimeTransaction(false);
    setMinimumAmount("");
    setOperationId(crypto.randomUUID());
  };

  const handleCreate = () => {
    if (!name.trim()) {
      toast({ title: "Invalid Input", description: "Internal Name is required.", variant: "destructive" });
      return;
    }

    const payload: CreateDiscountPayload = {
      name: name.trim(),
      code,
      discountType,
      duration,
      firstTimeTransaction,
      operationId,
    };

    const parsedValue = parseFloat(discountValue);
    if (isNaN(parsedValue) || parsedValue <= 0) {
      toast({ title: "Invalid Input", description: "Discount value must be a positive number.", variant: "destructive" });
      return;
    }

    if (discountType === 'percent') {
      if (parsedValue > 100) {
        toast({ title: "Invalid Input", description: "Percentage cannot exceed 100.", variant: "destructive" });
        return;
      }
      payload.percentOff = parsedValue;
    } else {
      payload.amountOff = Math.round(parsedValue * 100);
      payload.currency = currency;
    }

    if (duration === 'repeating') {
      const months = parseInt(durationInMonths);
      if (isNaN(months) || months < 1) {
        toast({ title: "Invalid Input", description: "Duration in months must be at least 1.", variant: "destructive" });
        return;
      }
      payload.durationInMonths = months;
    }

    if (maxRedemptions) {
      const redemptions = parseInt(maxRedemptions);
      if (!isNaN(redemptions) && redemptions > 0) {
        payload.maxRedemptions = redemptions;
      }
    }

    if (minimumAmount) {
      const min = parseFloat(minimumAmount);
      if (!isNaN(min) && min > 0) {
        payload.minimumAmount = Math.round(min * 100);
      }
    }

    if (expiresAt) {
      const date = new Date(expiresAt);
      if (date.getTime() > Date.now()) {
        payload.expiresAt = Math.floor(date.getTime() / 1000);
      } else {
        toast({ title: "Invalid Input", description: "Expiration date must be in the future.", variant: "destructive" });
        return;
      }
    }

    if (!code) {
      toast({ title: "Invalid Input", description: "Promotion code is required.", variant: "destructive" });
      return;
    }

    const pending = readPendingDiscount();
    if (pending) {
      const { operationId: _pendingId, ...pendingValues } = pending;
      const { operationId: _currentId, ...currentValues } = payload;
      if (JSON.stringify(pendingValues) !== JSON.stringify(currentValues)) {
        payload.operationId = crypto.randomUUID();
        setOperationId(payload.operationId);
        sessionStorage.removeItem(PENDING_DISCOUNT_KEY);
      }
    }

    createDiscountMutation.mutate(payload);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <Tag className="w-5 h-5 text-primary" />
            Coupons & Discounts
          </h3>
          <p className="text-sm text-muted-foreground">
            Manage promotional codes and special offers for your products.
          </p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => refetch()}
            disabled={isLoading}
            className="flex-1 sm:flex-none border-white/10 hover:bg-white/5"
            data-testid="button-refresh-discounts"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button 
            onClick={() => setShowCreateForm(true)}
            size="sm"
            className="flex-1 sm:flex-none bg-primary text-primary-foreground hover:bg-primary/90"
            data-testid="button-new-discount"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Code
          </Button>
        </div>
      </div>

      {isLoading && (
        <div className="glass-panel rounded-xl p-8 flex flex-col items-center justify-center text-center">
          <RefreshCw className="w-8 h-8 text-primary animate-spin mb-4" />
          <p className="text-muted-foreground">Loading discounts...</p>
        </div>
      )}

      {isError && (
        <div className="glass-panel rounded-xl p-8 border-destructive/20 bg-destructive/10 flex flex-col items-center justify-center text-center">
          <AlertTriangle className="w-8 h-8 text-destructive mb-4" />
          <p className="text-destructive font-medium">Failed to load discounts</p>
          <p className="text-sm text-destructive/80 mt-1">{error?.message}</p>
        </div>
      )}

      {!isLoading && !isError && data?.data && data.data.length === 0 && (
        <div className="glass-panel rounded-xl p-12 flex flex-col items-center justify-center text-center">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
            <Tag className="w-8 h-8 text-primary" />
          </div>
          <h4 className="text-lg font-medium text-white mb-2">No Discounts Active</h4>
          <p className="text-muted-foreground max-w-md mb-6">
            Create your first promotional code to offer discounts on your products.
          </p>
          <Button onClick={() => setShowCreateForm(true)} data-testid="button-empty-new-discount">
            <Plus className="w-4 h-4 mr-2" />
            Create Promotional Code
          </Button>
        </div>
      )}

      {!isLoading && !isError && data?.data && data.data.length > 0 && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <AnimatePresence>
            {data.data.map((discount) => {
              return (
                <motion.div
                  key={discount.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="glass-panel rounded-xl overflow-hidden flex flex-col"
                  data-testid={`card-discount-${discount.id}`}
                >
                  <div className="p-5 border-b border-white/5 flex items-start justify-between bg-black/20">
                    <div>
                      <h4 className="text-lg font-bold text-white uppercase tracking-wider">
                        {discount.name || 'Unnamed Discount'}
                      </h4>
                      <p className="text-sm text-muted-foreground mt-1 flex items-center">
                        <Clock className="w-3 h-3 mr-1" />
                        <span className="capitalize">{discount.duration}</span>
                        {discount.duration === 'repeating' && ` (${discount.durationInMonths}mo)`}
                        <span className="mx-2">•</span>
                        Created {format(new Date(discount.created * 1000), 'MMM d, yyyy')}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="inline-flex items-center justify-center px-3 py-1 rounded-full bg-primary/10 text-primary font-bold text-lg neon-border">
                        {discount.percentOff ? (
                          <>{discount.percentOff}% OFF</>
                        ) : (
                          <>{formatCurrency(discount.amountOff || 0, discount.currency || 'usd')} OFF</>
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col">
                    {discount.promotionCodes && discount.promotionCodes.length > 0 ? (
                      discount.promotionCodes.map(codeInfo => {
                        const isExpired = codeInfo.expiresAt ? (codeInfo.expiresAt * 1000) < Date.now() : false;
                        const isExhausted = codeInfo.maxRedemptions && codeInfo.timesRedeemed >= codeInfo.maxRedemptions;
                        const isActive = codeInfo.active && !isExpired && !isExhausted;

                        return (
                          <div key={codeInfo.id} className="p-4 border-b border-white/5 last:border-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-black/10">
                            <div className="space-y-3 flex-1">
                              <div className="flex items-center gap-3">
                                <span className="font-mono font-bold text-white bg-white/5 px-2 py-1 rounded border border-white/10 text-sm">
                                  {codeInfo.code}
                                </span>
                                {isActive ? (
                                  <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-xs">Active</Badge>
                                ) : (
                                  <Badge variant="outline" className="bg-muted text-muted-foreground border-white/10 text-xs">Inactive</Badge>
                                )}
                              </div>
                              
                              <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted-foreground">
                                <div className="flex items-center">
                                  <Users className="w-3 h-3 mr-1.5" />
                                  <span className="text-white mr-1">{codeInfo.timesRedeemed}</span> / {codeInfo.maxRedemptions ? codeInfo.maxRedemptions : '∞'} uses
                                </div>
                                <div className={`flex items-center ${isExpired ? 'text-destructive font-medium' : ''}`}>
                                  <Calendar className="w-3 h-3 mr-1.5" />
                                  {codeInfo.expiresAt ? `Expires ${format(new Date(codeInfo.expiresAt * 1000), 'MMM d, yyyy')}` : 'Never expires'}
                                </div>
                                {codeInfo.restrictions?.first_time_transaction && (
                                  <div className="flex items-center text-primary/80">
                                    <CheckCircle2 className="w-3 h-3 mr-1.5" /> New customers only
                                  </div>
                                )}
                                {codeInfo.restrictions?.minimum_amount && (
                                  <div className="flex items-center text-primary/80">
                                    <DollarSign className="w-3 h-3 mr-1.5" /> Min order {formatCurrency(codeInfo.restrictions.minimum_amount, codeInfo.restrictions.minimum_amount_currency || 'usd')}
                                  </div>
                                )}
                              </div>
                            </div>
                            
                            {isActive && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setCodeToDeactivate(codeInfo)}
                                className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0"
                                data-testid={`button-deactivate-${codeInfo.code}`}
                              >
                                <Ban className="w-4 h-4 mr-2" />
                                Deactivate
                              </Button>
                            )}
                          </div>
                        );
                      })
                    ) : (
                      <div className="p-4 text-center text-sm text-muted-foreground bg-black/10">
                        No promotional codes found for this discount.
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Deactivate Confirmation */}
      <AlertDialog open={!!codeToDeactivate} onOpenChange={(open) => !open && setCodeToDeactivate(null)}>
        <AlertDialogContent className="glass-panel border-destructive/30">
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate Promotional Code</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to deactivate the code <span className="font-mono font-bold text-white bg-white/10 px-1 py-0.5 rounded">{codeToDeactivate?.code}</span>? 
              This action cannot be undone, and customers will no longer be able to redeem it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-deactivate">Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => {
                if (codeToDeactivate) {
                  deactivateCodeMutation.mutate(codeToDeactivate.id);
                }
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deactivateCodeMutation.isPending}
              data-testid="button-confirm-deactivate"
            >
              {deactivateCodeMutation.isPending ? 'Deactivating...' : 'Deactivate Code'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Create Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={(open) => {
        if (!open && !sessionStorage.getItem(PENDING_DISCOUNT_KEY)) resetForm();
        setShowCreateForm(open);
      }}>
        <DialogContent className="glass-panel max-w-2xl border-white/10 p-0 overflow-hidden">
          <div className="p-6 border-b border-white/5 bg-black/20">
            <DialogTitle className="flex items-center gap-2 text-xl">
              <Plus className="w-5 h-5 text-primary" />
              Create Promotional Code
            </DialogTitle>
            <DialogDescription className="mt-2">
              Configure discount amount, duration, and redemption rules.
            </DialogDescription>
          </div>
          
          <div className="p-6 overflow-y-auto max-h-[70vh] space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="code" className="text-white">Promotion Code</Label>
                  <Input 
                    id="code"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s+/g, ''))}
                    placeholder="e.g. SUMMER2024"
                    className="bg-black/20 border-white/10 font-mono uppercase mt-1.5"
                    data-testid="input-discount-code"
                  />
                  <p className="text-xs text-muted-foreground mt-1">The code customers will enter at checkout.</p>
                </div>

                <div>
                  <Label htmlFor="name" className="text-white">Internal Name</Label>
                  <Input 
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Summer Sale Campaign"
                    className="bg-black/20 border-white/10 mt-1.5"
                    data-testid="input-discount-name"
                  />
                  <p className="text-xs text-muted-foreground mt-1">Required to identify the campaign internally.</p>
                </div>

                <div className="space-y-3 pt-2">
                  <Label className="text-white">Discount Value</Label>
                  <div className="flex gap-2">
                    <Select value={discountType} onValueChange={(v: 'percent' | 'amount') => setDiscountType(v)}>
                      <SelectTrigger className="w-[120px] bg-black/20 border-white/10" data-testid="select-discount-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="percent">Percentage</SelectItem>
                        <SelectItem value="amount">Fixed Amt</SelectItem>
                      </SelectContent>
                    </Select>
                    
                    <div className="relative flex-1">
                      {discountType === 'amount' && (
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"><DollarSign className="w-4 h-4"/></span>
                      )}
                      <Input 
                        type="number"
                        min="0"
                        step={discountType === 'percent' ? "1" : "0.01"}
                        max={discountType === 'percent' ? "100" : undefined}
                        value={discountValue}
                        onChange={(e) => setDiscountValue(e.target.value)}
                        placeholder={discountType === 'percent' ? "20" : "15.00"}
                        className={`bg-black/20 border-white/10 ${discountType === 'amount' ? 'pl-8' : ''} ${discountType === 'percent' ? 'pr-8' : ''}`}
                        data-testid="input-discount-value"
                      />
                      {discountType === 'percent' && (
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"><Percent className="w-4 h-4"/></span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <Label className="text-white">Duration</Label>
                  <Select value={duration} onValueChange={(v: 'once' | 'forever' | 'repeating') => setDuration(v)}>
                    <SelectTrigger className="bg-black/20 border-white/10" data-testid="select-discount-duration">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="once">Once (first invoice only)</SelectItem>
                      <SelectItem value="forever">Forever (all invoices)</SelectItem>
                      <SelectItem value="repeating">Repeating (multiple months)</SelectItem>
                    </SelectContent>
                  </Select>

                  {duration === 'repeating' && (
                    <div className="pt-2 animate-in fade-in slide-in-from-top-2">
                      <Label htmlFor="durationInMonths" className="text-sm">Months Duration</Label>
                      <Input 
                        id="durationInMonths"
                        type="number"
                        min="1"
                        value={durationInMonths}
                        onChange={(e) => setDurationInMonths(e.target.value)}
                        placeholder="e.g. 3"
                        className="bg-black/20 border-white/10 mt-1.5"
                        data-testid="input-discount-months"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-4 md:border-l md:border-white/5 md:pl-6">
                <div>
                  <h4 className="text-sm font-semibold text-white mb-4">Restrictions & Limits</h4>
                  
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="maxRedemptions" className="text-sm">Max Redemptions <span className="text-muted-foreground font-normal">(Optional)</span></Label>
                      <Input 
                        id="maxRedemptions"
                        type="number"
                        min="1"
                        value={maxRedemptions}
                        onChange={(e) => setMaxRedemptions(e.target.value)}
                        placeholder="Unlimited"
                        className="bg-black/20 border-white/10 mt-1.5"
                        data-testid="input-discount-max-redemptions"
                      />
                    </div>

                    <div>
                      <Label htmlFor="expiresAt" className="text-sm">Expiration Date <span className="text-muted-foreground font-normal">(Optional)</span></Label>
                      <Input 
                        id="expiresAt"
                        type="datetime-local"
                        value={expiresAt}
                        onChange={(e) => setExpiresAt(e.target.value)}
                        className="bg-black/20 border-white/10 mt-1.5 dark:[color-scheme:dark]"
                        data-testid="input-discount-expiration"
                      />
                    </div>

                    <div>
                      <Label htmlFor="minimumAmount" className="text-sm">Minimum Order Amount ($) <span className="text-muted-foreground font-normal">(Optional)</span></Label>
                      <Input 
                        id="minimumAmount"
                        type="number"
                        min="0"
                        step="0.01"
                        value={minimumAmount}
                        onChange={(e) => setMinimumAmount(e.target.value)}
                        placeholder="0.00"
                        className="bg-black/20 border-white/10 mt-1.5"
                        data-testid="input-discount-min-amount"
                      />
                    </div>

                    <div className="flex items-center justify-between p-3 rounded-lg border border-white/5 bg-black/20 mt-2">
                      <div className="space-y-0.5">
                        <Label htmlFor="firstTimeTransaction" className="text-sm font-medium">New Customers Only</Label>
                        <p className="text-xs text-muted-foreground">Require first-time transaction</p>
                      </div>
                      <Switch 
                        id="firstTimeTransaction"
                        checked={firstTimeTransaction}
                        onCheckedChange={setFirstTimeTransaction}
                        data-testid="switch-discount-first-time"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <div className="p-4 border-t border-white/5 bg-black/40 flex justify-end gap-2">
            <Button 
              variant="ghost" 
              onClick={() => setShowCreateForm(false)}
              disabled={createDiscountMutation.isPending}
              data-testid="button-cancel-create"
            >
              Cancel
            </Button>
            <Button 
              onClick={handleCreate}
              className="bg-primary text-primary-foreground hover:bg-primary/90 min-w-[120px]"
              disabled={createDiscountMutation.isPending}
              data-testid="button-submit-discount"
            >
              {createDiscountMutation.isPending ? (
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Plus className="w-4 h-4 mr-2" />
              )}
              Create Code
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
