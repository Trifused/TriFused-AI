import { useState, useRef, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { Send, Bot, User, Loader2, Sparkles, ArrowRight, Shield, Globe, Code, FileSearch, Cpu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface UserContext {
  name: string;
  isAuthenticated: boolean;
  isAdmin: boolean;
}

interface ChatResponse {
  message: string;
  userContext: UserContext;
}

const quickPrompts = [
  { label: "AI Readiness Check", icon: Cpu, prompt: "How can I check if my website is ready for AI agents?" },
  { label: "Website Grader", icon: Globe, prompt: "Tell me about the Vibe2A website grader and what it scores." },
  { label: "Security Scan", icon: Shield, prompt: "What security scanning features does Trifused offer?" },
  { label: "Vibe Coding Guide", icon: Code, prompt: "Explain vibe coding principles and how to get started." },
  { label: "MCP Compliance", icon: FileSearch, prompt: "What is MCP compliance and why does it matter for my site?" },
];

export default function AIChatWidget() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [userContext, setUserContext] = useState<UserContext | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const heroInputRef = useRef<HTMLTextAreaElement>(null);

  const chatMutation = useMutation({
    mutationFn: async (message: string) => {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          message,
          conversationHistory: messages.slice(-10),
        }),
      });
      if (!response.ok) {
        throw new Error("Failed to send message");
      }
      return response.json() as Promise<ChatResponse>;
    },
    onSuccess: (data) => {
      setMessages((prev) => [...prev, { role: "assistant", content: data.message }]);
      setUserContext(data.userContext);
    },
    onError: () => {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "I'm sorry, I encountered an error. Please try again." },
      ]);
    },
  });

  const sendMessage = (text: string) => {
    if (!text.trim() || chatMutation.isPending) return;
    const userMessage = text.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userMessage }]);
    chatMutation.mutate(userMessage);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleSuggestionClick = (prompt: string) => {
    sendMessage(prompt);
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const hasConversation = messages.length > 0 || chatMutation.isPending;

  if (!hasConversation) {
    return (
      <div data-testid="ai-chat-widget" className="flex flex-col items-center">
        <div className="flex items-center gap-2 mb-2">
          <Bot className="w-6 h-6 text-primary" />
          <h3 className="text-lg font-semibold text-white">Ellen</h3>
          <Sparkles className="w-4 h-4 text-primary" />
        </div>
        <p className="text-muted-foreground mb-6 text-center">
          Your AI guide to Trifused. Ask anything.
        </p>

        <div className="w-full max-w-2xl glass-panel rounded-2xl p-6 mb-8">
          <form onSubmit={handleSubmit}>
            <Textarea
              ref={heroInputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about AI readiness, website grading, security..."
              className="resize-none min-h-[100px] bg-background/30 border-none text-base placeholder:text-muted-foreground/50 focus-visible:ring-0 focus-visible:ring-offset-0 mb-4"
              rows={3}
              disabled={chatMutation.isPending}
              data-testid="chat-hero-input"
            />
            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={!input.trim() || chatMutation.isPending}
                className="bg-primary hover:bg-primary/90 text-primary-foreground px-6 py-2 rounded-full font-medium text-sm gap-2"
                data-testid="chat-hero-submit"
              >
                {chatMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    Ask Ellen
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </Button>
            </div>
          </form>
        </div>

        <p className="text-sm text-muted-foreground/70 mb-4">
          Not sure where to start? Try one of these:
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          {quickPrompts.map((item, i) => (
            <button
              key={i}
              onClick={() => handleSuggestionClick(item.prompt)}
              className="flex items-center gap-2 px-4 py-2 glass-panel rounded-full border border-border/50 hover:border-primary/50 hover:bg-primary/5 transition-all text-sm text-white cursor-pointer"
              disabled={chatMutation.isPending}
              data-testid={`chat-suggestion-${i}`}
            >
              <item.icon className="w-4 h-4 text-primary" />
              {item.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="glass-panel rounded-xl overflow-hidden flex flex-col h-[500px]" data-testid="ai-chat-widget">
      <div className="bg-primary/10 px-4 py-3 border-b border-primary/20 flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
          <Bot className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h3 className="font-semibold text-white flex items-center gap-2">
            Ellen
            <Sparkles className="w-4 h-4 text-primary" />
          </h3>
          <p className="text-xs text-muted-foreground">
            {userContext?.isAuthenticated
              ? `Hi ${userContext.name}${userContext.isAdmin ? " (Admin)" : ""}`
              : "AI Assistant"}
          </p>
        </div>
      </div>

      <ScrollArea className="flex-1 p-4" ref={scrollRef}>
        <div className="space-y-4">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              data-testid={`chat-message-${msg.role}-${i}`}
            >
              {msg.role === "assistant" && (
                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4 text-primary" />
                </div>
              )}
              <div
                className={`max-w-[80%] rounded-lg px-4 py-2 ${
                  msg.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted/50 text-foreground"
                }`}
              >
                <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
              </div>
              {msg.role === "user" && (
                <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center shrink-0">
                  <User className="w-4 h-4 text-muted-foreground" />
                </div>
              )}
            </div>
          ))}
          {chatMutation.isPending && (
            <div className="flex gap-3 justify-start">
              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 text-primary" />
              </div>
              <div className="bg-muted/50 rounded-lg px-4 py-2">
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      <form onSubmit={handleSubmit} className="p-4 border-t border-border/50">
        <div className="flex gap-2">
          <Textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask Ellen about AI, vibe coding, or Trifused services..."
            className="resize-none min-h-[44px] max-h-[120px] bg-background/50"
            rows={1}
            disabled={chatMutation.isPending}
            data-testid="chat-input"
          />
          <Button
            type="submit"
            size="icon"
            disabled={!input.trim() || chatMutation.isPending}
            className="shrink-0"
            data-testid="chat-send-button"
          >
            {chatMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
