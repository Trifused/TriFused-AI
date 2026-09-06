import { useState } from "react";
import { motion } from "framer-motion";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { 
  Code, 
  Key, 
  Zap, 
  Shield, 
  Globe, 
  Copy, 
  Check, 
  ArrowRight,
  Terminal,
  BookOpen,
  Gauge,
  Lock,
  Bot
} from "lucide-react";

interface TrialKeyResponse {
  success: boolean;
  apiKey: string;
  quota: {
    total: number;
    remaining: number;
  };
  expiresAt: string;
}

export default function Developers() {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const generateKeyMutation = useMutation({
    mutationFn: async (email: string) => {
      const res = await fetch("/api/keys/trial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to generate API key");
      }
      return res.json() as Promise<TrialKeyResponse>;
    },
    onSuccess: (data) => {
      setGeneratedKey(data.apiKey);
      toast({
        title: "API Key Generated!",
        description: `You have ${data.quota.total} free scans. Key expires in 30 days.`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleGenerateKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      toast({
        title: "Email Required",
        description: "Please enter your email to get your API key.",
        variant: "destructive",
      });
      return;
    }
    generateKeyMutation.mutate(email);
  };

  const copyToClipboard = async (text: string, id: string) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        // Fallback for non-HTTPS or unsupported browsers
        const textArea = document.createElement("textarea");
        textArea.value = text;
        textArea.style.position = "fixed";
        textArea.style.left = "-999999px";
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
      }
      setCopiedCode(id);
      setTimeout(() => setCopiedCode(null), 2000);
      toast({
        title: "Copied!",
        description: "Code copied to clipboard.",
      });
    } catch (err) {
      toast({
        title: "Copy failed",
        description: "Please select and copy the text manually.",
        variant: "destructive",
      });
    }
  };

  const curlExample = `curl -X POST "https://vibe2a.com/api/grade" \\
  -H "Content-Type: application/json" \\
  -H "X-API-Key: ${generatedKey || 'YOUR_API_KEY'}" \\
  -d '{"url": "https://example.com"}'`;

  const pythonExample = `import requests

response = requests.post(
    "https://vibe2a.com/api/grade",
    headers={
        "Content-Type": "application/json",
        "X-API-Key": "${generatedKey || 'YOUR_API_KEY'}"
    },
    json={"url": "https://example.com"}
)

result = response.json()
print(f"Overall Score: {result['overallScore']}/100")`;

  const jsExample = `const response = await fetch("https://vibe2a.com/api/grade", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "X-API-Key": "${generatedKey || 'YOUR_API_KEY'}"
  },
  body: JSON.stringify({ url: "https://example.com" })
});

const result = await response.json();
console.log(\`Overall Score: \${result.overallScore}/100\`);`;

  const exampleResponse = `{
  "url": "https://example.com",
  "overallScore": 78,
  "seoScore": 85,
  "securityScore": 72,
  "performanceScore": 80,
  "accessibilityScore": 75,
  "aiReadinessScore": 45,
  "recommendations": [
    "Add structured data (JSON-LD)",
    "Include robots.txt and llms.txt",
    "Enable Content-Security-Policy header"
  ],
  "shareToken": "abc123xyz",
  "createdAt": "2026-01-13T22:30:00Z"
}`;

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-12 max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm mb-6">
            <Bot className="w-4 h-4" />
            Built for AI Agents
          </div>
          <h1 className="text-4xl md:text-5xl font-bold font-heading text-white mb-4">
            Vibe2A API
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Grade any website for SEO, security, performance, and AI-readiness. 
            Perfect for AI agents building and validating web applications.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-12"
        >
          <Card className="glass-panel border-primary/20 overflow-hidden">
            <div className="bg-gradient-to-r from-primary/20 to-purple-500/20 p-6 md:p-8">
              <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                <div>
                  <h2 className="text-2xl font-bold text-white mb-2 flex items-center gap-2">
                    <Zap className="w-6 h-6 text-yellow-400" />
                    Get 10 Free Scans
                  </h2>
                  <p className="text-muted-foreground">
                    No credit card required. Instant API key generation.
                  </p>
                </div>
                
                {!generatedKey ? (
                  <form onSubmit={handleGenerateKey} className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
                    <Input
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full sm:w-64 bg-white/10 border-white/20"
                      data-testid="input-trial-email"
                    />
                    <Button 
                      type="submit" 
                      disabled={generateKeyMutation.isPending}
                      className="whitespace-nowrap"
                      data-testid="btn-generate-key"
                    >
                      {generateKeyMutation.isPending ? "Generating..." : "Get Free API Key"}
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </form>
                ) : (
                  <div className="flex flex-col gap-2 w-full md:w-auto">
                    <Label className="text-sm text-muted-foreground">Your API Key (copy now - shown once)</Label>
                    <div className="flex items-center gap-2">
                      <code className="bg-black/50 px-4 py-2 rounded-lg text-green-400 font-mono text-sm">
                        {generatedKey}
                      </code>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => copyToClipboard(generatedKey, "key")}
                        data-testid="btn-copy-key"
                      >
                        {copiedCode === "key" ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid md:grid-cols-4 gap-4 mb-12"
        >
          {[
            { icon: Globe, label: "Any Website", desc: "Grade any public URL" },
            { icon: Gauge, label: "5 Score Categories", desc: "SEO, Security, Performance, A11y, AI" },
            { icon: Shield, label: "Secure API", desc: "HTTPS with rate limiting" },
            { icon: Lock, label: "Your Data", desc: "Results stored securely" },
          ].map((item, idx) => (
            <Card key={idx} className="glass-panel text-center p-4">
              <item.icon className="w-8 h-8 text-primary mx-auto mb-2" />
              <h3 className="font-semibold text-white">{item.label}</h3>
              <p className="text-sm text-muted-foreground">{item.desc}</p>
            </Card>
          ))}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mb-12"
        >
          <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
            <Terminal className="w-6 h-6" />
            Quick Start
          </h2>

          <Tabs defaultValue="curl" className="w-full">
            <TabsList className="grid w-full grid-cols-3 mb-4">
              <TabsTrigger value="curl">cURL</TabsTrigger>
              <TabsTrigger value="python">Python</TabsTrigger>
              <TabsTrigger value="javascript">JavaScript</TabsTrigger>
            </TabsList>

            <TabsContent value="curl">
              <Card className="glass-panel">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm text-muted-foreground">Terminal</CardTitle>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(curlExample, "curl")}
                    >
                      {copiedCode === "curl" ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <pre className="bg-black/50 p-4 rounded-lg overflow-x-auto text-sm">
                    <code className="text-green-400">{curlExample}</code>
                  </pre>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="python">
              <Card className="glass-panel">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm text-muted-foreground">Python</CardTitle>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(pythonExample, "python")}
                    >
                      {copiedCode === "python" ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <pre className="bg-black/50 p-4 rounded-lg overflow-x-auto text-sm">
                    <code className="text-green-400">{pythonExample}</code>
                  </pre>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="javascript">
              <Card className="glass-panel">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm text-muted-foreground">JavaScript / Node.js</CardTitle>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(jsExample, "js")}
                    >
                      {copiedCode === "js" ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <pre className="bg-black/50 p-4 rounded-lg overflow-x-auto text-sm">
                    <code className="text-green-400">{jsExample}</code>
                  </pre>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="grid md:grid-cols-2 gap-8 mb-12"
        >
          <div>
            <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
              <BookOpen className="w-6 h-6" />
              API Reference
            </h2>

            <Card className="glass-panel mb-4">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-1 bg-green-500/20 text-green-400 text-xs font-mono rounded">POST</span>
                  <code className="text-white font-mono">/api/grade</code>
                </div>
                <CardDescription>Grade a website for SEO, security, performance, accessibility, and AI-readiness.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <Label className="text-sm text-muted-foreground">Request Body</Label>
                    <pre className="bg-black/50 p-3 rounded-lg text-sm mt-1">
                      <code className="text-cyan-400">{`{ "url": "https://example.com" }`}</code>
                    </pre>
                  </div>
                  <div>
                    <Label className="text-sm text-muted-foreground">Headers</Label>
                    <pre className="bg-black/50 p-3 rounded-lg text-sm mt-1">
                      <code className="text-cyan-400">{`X-API-Key: your_api_key
Content-Type: application/json`}</code>
                    </pre>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="glass-panel">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-1 bg-blue-500/20 text-blue-400 text-xs font-mono rounded">GET</span>
                  <code className="text-white font-mono">/api/grade/:shareToken</code>
                </div>
                <CardDescription>Retrieve a previously generated grade report.</CardDescription>
              </CardHeader>
            </Card>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
              <Code className="w-6 h-6" />
              Response Format
            </h2>

            <Card className="glass-panel">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm text-muted-foreground">Example Response</CardTitle>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => copyToClipboard(exampleResponse, "response")}
                  >
                    {copiedCode === "response" ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <pre className="bg-black/50 p-4 rounded-lg overflow-x-auto text-sm max-h-80">
                  <code className="text-green-400">{exampleResponse}</code>
                </pre>
              </CardContent>
            </Card>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mb-12"
        >
          <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
            <Key className="w-6 h-6" />
            Rate Limits
          </h2>

          <div className="grid md:grid-cols-4 gap-4">
            {[
              { tier: "Trial", limit: "10 scans total", price: "Free", highlight: true },
              { tier: "Starter", limit: "1,000/month", price: "$25/mo" },
              { tier: "Pro", limit: "5,000/month", price: "$99/mo" },
              { tier: "Enterprise", limit: "100,000/month", price: "Contact us" },
            ].map((plan, idx) => (
              <Card 
                key={idx} 
                className={`glass-panel text-center p-6 ${plan.highlight ? 'border-primary/50 bg-primary/5' : ''}`}
              >
                <h3 className="font-bold text-white text-lg mb-1">{plan.tier}</h3>
                <p className="text-2xl font-bold text-primary mb-2">{plan.limit}</p>
                <p className="text-sm text-muted-foreground">{plan.price}</p>
              </Card>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="text-center"
        >
          <Card className="glass-panel p-8">
            <Bot className="w-12 h-12 text-primary mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-2">Built for AI Agents</h2>
            <p className="text-muted-foreground mb-6 max-w-lg mx-auto">
              Vibe2A's API is designed for AI agents to automatically grade and improve the websites they build. 
              Get instant feedback on SEO, security, and AI-readiness.
            </p>
            <div className="flex justify-center gap-4">
              <Button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
                Get Your API Key
              </Button>
              <Button variant="outline" onClick={() => window.location.href = "/grader"}>
                Try the Grader
              </Button>
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
