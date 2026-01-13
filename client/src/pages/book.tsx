import { useState, useEffect } from "react";
import { useParams } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { format, addDays, startOfToday, isSameDay } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { 
  Calendar as CalendarIcon, 
  Clock, 
  User, 
  Mail, 
  MessageSquare,
  CheckCircle2,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Video
} from "lucide-react";

interface BookingInfo {
  slug: string;
  firstName: string;
  lastName: string;
  profileImageUrl: string | null;
  duration: number;
  timezone: string;
}

interface AvailableSlot {
  start: string;
  end: string;
  formatted: string;
}

interface AvailabilityResponse {
  slots: AvailableSlot[];
  duration: number;
  timezone: string;
}

interface BookingResult {
  success: boolean;
  event: {
    id: string;
    summary: string;
    start: string;
    end: string;
    htmlLink?: string;
  };
}

type BookingStep = "calendar" | "time" | "details" | "confirmation";

export default function BookingPage() {
  const params = useParams<{ slug: string }>();
  const { toast } = useToast();
  
  const [step, setStep] = useState<BookingStep>("calendar");
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<AvailableSlot | null>(null);
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [bookingResult, setBookingResult] = useState<BookingResult | null>(null);
  
  const [calendarStartDate, setCalendarStartDate] = useState(startOfToday());

  const { data: bookingInfo, isLoading: loadingInfo, error: infoError } = useQuery<BookingInfo>({
    queryKey: ["/api/booking", params.slug],
    queryFn: async () => {
      const res = await fetch(`/api/booking/${params.slug}`);
      if (!res.ok) {
        if (res.status === 404) throw new Error("Booking page not found");
        throw new Error("Failed to load booking page");
      }
      return res.json();
    },
    enabled: !!params.slug,
  });

  const selectedDateStr = selectedDate ? format(selectedDate, 'yyyy-MM-dd') : null;

  const { data: availability, isLoading: loadingSlots, refetch: refetchSlots } = useQuery<AvailabilityResponse>({
    queryKey: ["/api/booking", params.slug, "availability", selectedDateStr],
    queryFn: async () => {
      const res = await fetch(`/api/booking/${params.slug}/availability?date=${selectedDateStr}`);
      if (!res.ok) throw new Error("Failed to load availability");
      return res.json();
    },
    enabled: !!params.slug && !!selectedDate,
  });

  const bookMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/booking/${params.slug}/book`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startTime: selectedSlot?.start,
          endTime: selectedSlot?.end,
          guestName,
          guestEmail,
          notes,
        }),
      });
      if (!res.ok) throw new Error("Failed to book appointment");
      return res.json() as Promise<BookingResult>;
    },
    onSuccess: (data) => {
      setBookingResult(data);
      setStep("confirmation");
      toast({
        title: "Booking Confirmed!",
        description: "You will receive a calendar invite shortly.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Booking Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleDateSelect = (date: Date) => {
    setSelectedDate(date);
    setSelectedSlot(null);
    setStep("time");
  };

  const handleSlotSelect = (slot: AvailableSlot) => {
    setSelectedSlot(slot);
    setStep("details");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName || !guestEmail) {
      toast({
        title: "Missing Information",
        description: "Please fill in your name and email.",
        variant: "destructive",
      });
      return;
    }
    bookMutation.mutate();
  };

  const generateCalendarDays = () => {
    const days = [];
    for (let i = 0; i < 14; i++) {
      days.push(addDays(calendarStartDate, i));
    }
    return days;
  };

  if (loadingInfo) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (infoError || !bookingInfo) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="glass-panel border-white/10 max-w-md">
          <CardContent className="pt-6 text-center">
            <p className="text-red-400 mb-4">This booking page doesn't exist or is not available.</p>
            <Button variant="outline" onClick={() => window.location.href = "/"}>
              Go Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const hostName = `${bookingInfo.firstName || ""} ${bookingInfo.lastName || ""}`.trim() || "Host";

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-12 max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Card className="glass-panel border-white/10 overflow-hidden">
            <div className="grid md:grid-cols-3">
              <div className="md:col-span-1 bg-gradient-to-br from-primary/20 to-purple-500/20 p-6 border-r border-white/10">
                <div className="flex flex-col items-center text-center mb-6">
                  <Avatar className="w-20 h-20 mb-4">
                    {bookingInfo.profileImageUrl ? (
                      <AvatarImage src={bookingInfo.profileImageUrl} alt={hostName} />
                    ) : (
                      <AvatarFallback className="bg-primary/20 text-primary text-2xl">
                        {bookingInfo.firstName?.[0] || "?"}
                      </AvatarFallback>
                    )}
                  </Avatar>
                  <h2 className="text-xl font-bold text-white">{hostName}</h2>
                  <p className="text-muted-foreground text-sm">Book a meeting</p>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center gap-3 text-sm">
                    <Clock className="w-4 h-4 text-primary" />
                    <span className="text-muted-foreground">{bookingInfo.duration} minutes</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <Video className="w-4 h-4 text-primary" />
                    <span className="text-muted-foreground">Google Meet</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <CalendarIcon className="w-4 h-4 text-primary" />
                    <span className="text-muted-foreground">{bookingInfo.timezone}</span>
                  </div>
                </div>

                {selectedDate && (
                  <div className="mt-6 p-3 bg-white/5 rounded-lg">
                    <p className="text-xs text-muted-foreground mb-1">Selected Date</p>
                    <p className="text-white font-medium">{format(selectedDate, "EEEE, MMMM d")}</p>
                  </div>
                )}

                {selectedSlot && (
                  <div className="mt-3 p-3 bg-white/5 rounded-lg">
                    <p className="text-xs text-muted-foreground mb-1">Selected Time</p>
                    <p className="text-white font-medium">{selectedSlot.formatted}</p>
                  </div>
                )}
              </div>

              <div className="md:col-span-2 p-6">
                <AnimatePresence mode="wait">
                  {step === "calendar" && (
                    <motion.div
                      key="calendar"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                    >
                      <h3 className="text-lg font-semibold text-white mb-4">Select a Date</h3>
                      
                      <div className="flex items-center justify-between mb-4">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setCalendarStartDate(addDays(calendarStartDate, -7))}
                          disabled={isSameDay(calendarStartDate, startOfToday())}
                          data-testid="btn-prev-week"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </Button>
                        <span className="text-sm text-muted-foreground">
                          {format(calendarStartDate, "MMM yyyy")}
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setCalendarStartDate(addDays(calendarStartDate, 7))}
                          data-testid="btn-next-week"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </Button>
                      </div>

                      <div className="grid grid-cols-7 gap-2">
                        {generateCalendarDays().map((date, idx) => {
                          const isToday = isSameDay(date, startOfToday());
                          const isPast = date < startOfToday();
                          
                          return (
                            <Button
                              key={idx}
                              variant="outline"
                              className={`h-16 flex flex-col items-center justify-center ${
                                isPast ? "opacity-50 cursor-not-allowed" : "hover:border-primary"
                              } ${isToday ? "border-primary/50" : ""}`}
                              disabled={isPast}
                              onClick={() => handleDateSelect(date)}
                              data-testid={`date-${format(date, "yyyy-MM-dd")}`}
                            >
                              <span className="text-xs text-muted-foreground">
                                {format(date, "EEE")}
                              </span>
                              <span className="text-lg font-medium">{format(date, "d")}</span>
                            </Button>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}

                  {step === "time" && (
                    <motion.div
                      key="time"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                    >
                      <div className="flex items-center gap-2 mb-4">
                        <Button variant="ghost" size="sm" onClick={() => setStep("calendar")}>
                          <ChevronLeft className="w-4 h-4 mr-1" />
                          Back
                        </Button>
                        <h3 className="text-lg font-semibold text-white">Select a Time</h3>
                      </div>

                      {loadingSlots && (
                        <div className="flex items-center justify-center py-12">
                          <Loader2 className="w-6 h-6 animate-spin text-primary" />
                        </div>
                      )}

                      {!loadingSlots && availability?.slots.length === 0 && (
                        <div className="text-center py-12">
                          <p className="text-muted-foreground">No available times for this date.</p>
                          <Button variant="outline" className="mt-4" onClick={() => setStep("calendar")}>
                            Choose another date
                          </Button>
                        </div>
                      )}

                      {!loadingSlots && availability && availability.slots.length > 0 && (
                        <div className="grid grid-cols-3 gap-2 max-h-80 overflow-y-auto">
                          {availability.slots.map((slot, idx) => (
                            <Button
                              key={idx}
                              variant="outline"
                              className="hover:border-primary"
                              onClick={() => handleSlotSelect(slot)}
                              data-testid={`slot-${idx}`}
                            >
                              {slot.formatted}
                            </Button>
                          ))}
                        </div>
                      )}
                    </motion.div>
                  )}

                  {step === "details" && (
                    <motion.div
                      key="details"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                    >
                      <div className="flex items-center gap-2 mb-4">
                        <Button variant="ghost" size="sm" onClick={() => setStep("time")}>
                          <ChevronLeft className="w-4 h-4 mr-1" />
                          Back
                        </Button>
                        <h3 className="text-lg font-semibold text-white">Your Details</h3>
                      </div>

                      <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                          <Label htmlFor="name" className="flex items-center gap-2">
                            <User className="w-4 h-4" />
                            Your Name
                          </Label>
                          <Input
                            id="name"
                            value={guestName}
                            onChange={(e) => setGuestName(e.target.value)}
                            placeholder="John Doe"
                            required
                            className="mt-1"
                            data-testid="input-name"
                          />
                        </div>

                        <div>
                          <Label htmlFor="email" className="flex items-center gap-2">
                            <Mail className="w-4 h-4" />
                            Your Email
                          </Label>
                          <Input
                            id="email"
                            type="email"
                            value={guestEmail}
                            onChange={(e) => setGuestEmail(e.target.value)}
                            placeholder="john@example.com"
                            required
                            className="mt-1"
                            data-testid="input-email"
                          />
                        </div>

                        <div>
                          <Label htmlFor="notes" className="flex items-center gap-2">
                            <MessageSquare className="w-4 h-4" />
                            Notes (optional)
                          </Label>
                          <Textarea
                            id="notes"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="What would you like to discuss?"
                            className="mt-1"
                            rows={3}
                            data-testid="input-notes"
                          />
                        </div>

                        <Button
                          type="submit"
                          className="w-full"
                          disabled={bookMutation.isPending}
                          data-testid="btn-confirm-booking"
                        >
                          {bookMutation.isPending ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Booking...
                            </>
                          ) : (
                            "Confirm Booking"
                          )}
                        </Button>
                      </form>
                    </motion.div>
                  )}

                  {step === "confirmation" && bookingResult && (
                    <motion.div
                      key="confirmation"
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="text-center py-8"
                    >
                      <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-6">
                        <CheckCircle2 className="w-8 h-8 text-green-400" />
                      </div>
                      
                      <h3 className="text-2xl font-bold text-white mb-2">You're Booked!</h3>
                      <p className="text-muted-foreground mb-6">
                        A calendar invitation has been sent to {guestEmail}
                      </p>

                      <div className="glass-panel p-4 rounded-lg text-left mb-6">
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Date</span>
                            <span className="text-white">{selectedDate && format(selectedDate, "EEEE, MMMM d, yyyy")}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Time</span>
                            <span className="text-white">{selectedSlot?.formatted}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Duration</span>
                            <span className="text-white">{bookingInfo.duration} minutes</span>
                          </div>
                        </div>
                      </div>

                      {bookingResult.event.htmlLink && (
                        <Button asChild variant="outline">
                          <a href={bookingResult.event.htmlLink} target="_blank" rel="noopener noreferrer">
                            <CalendarIcon className="w-4 h-4 mr-2" />
                            Open in Google Calendar
                          </a>
                        </Button>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
