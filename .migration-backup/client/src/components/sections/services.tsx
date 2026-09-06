import { motion } from "framer-motion";
import { useLocation } from "wouter";
import secureWorkstationImg from "@assets/generated_images/secure_workstation_with_shield.png";
import dataServerImg from "@assets/generated_images/data_server_room_analytics.png";
import passwordSecurityImg from "@assets/generated_images/password_security_vault_keys.png";
import cloudInfraImg from "@assets/generated_images/cloud_computing_infrastructure.png";
import siemSecurityImg from "@assets/generated_images/siem_security_monitoring_dashboard.png";
import pentestingImg from "@assets/generated_images/penetration_testing_hacking_visual.png";
import mdrThreatImg from "@assets/generated_images/mdr_threat_hunting_radar.png";
import mdmImg from "@assets/generated_images/mobile_device_management_dashboard.png";
import cloudDbImg from "@assets/generated_images/cloud_database_architecture_nodes.png";
import aiCodingImg from "@assets/generated_images/ai_native_development_coding.png";
import aiMarketingImg from "@assets/generated_images/ai_marketing_growth_engine.png";
import { ArrowUpRight, Shield, Server, BrainCircuit, Code, Database, Cloud, Smartphone, Lock, Monitor, HardDrive, KeyRound, Activity } from "lucide-react";

const services = [
  {
    id: "secure-workstations",
    title: "Secure Workstations",
    description: "Simple secure workstations with the latest software and security updates. Keep your endpoints protected and compliant.",
    icon: Monitor,
    image: secureWorkstationImg,
    color: "text-blue-400"
  },
  {
    id: "data-services",
    title: "Data Backup & Recovery",
    description: "Deep insights into your servers and data with advanced monitoring tools. Recover any system in 30 minutes.",
    icon: HardDrive,
    image: dataServerImg,
    color: "text-green-400"
  },
  {
    id: "accounts-security",
    title: "Accounts, Passwords & Security",
    description: "Protect your passwords and accounts, keep them secure and use Multi-Factor Authentication for maximum protection.",
    icon: KeyRound,
    image: passwordSecurityImg,
    color: "text-yellow-400"
  },
  {
    id: "cloud-systems",
    title: "Cloud Systems",
    description: "From Office 365 to Microsoft Azure and Amazon hosted servers - built and managed for you with enterprise-grade reliability.",
    icon: Cloud,
    image: cloudInfraImg,
    color: "text-purple-400"
  },
  {
    id: "advanced-security",
    title: "Advanced Security",
    description: "Security monitoring using SIEM and EDR tools leveraging emerging AI for real-time threat detection and response.",
    icon: Activity,
    image: siemSecurityImg,
    color: "text-red-400"
  },
  {
    id: "pentesting",
    title: "Advanced Pen-Testing",
    description: "Offensive security protocols simulating sophisticated cyber-attacks to identify and patch vulnerabilities before exploitation.",
    icon: Lock,
    image: pentestingImg,
    color: "text-orange-400"
  },
  {
    id: "mdr",
    title: "MDR & Threat Hunting",
    description: "Managed Detection and Response systems that actively hunt for threats across your endpoints, networks, and cloud environments.",
    icon: Shield,
    image: mdrThreatImg,
    color: "text-cyan-400"
  },
  {
    id: "mdm",
    title: "Mobile Device Management",
    description: "Secure, remote administration of mobile endpoints. Enforce encryption, wipe lost devices, and manage app deployment at scale.",
    icon: Smartphone,
    image: mdmImg,
    color: "text-pink-400"
  },
  {
    id: "cloud-db",
    title: "Cloud & Database Architecture",
    description: "Scalable, resilient cloud infrastructure design. Optimized database clusters for high-availability and zero-latency performance.",
    icon: Database,
    image: cloudDbImg,
    color: "text-indigo-400"
  },
  {
    id: "coding",
    title: "AI-Native Development",
    description: "Building LLM-friendly websites with semantic search optimization. From chatbots to AI agents, we build for AI discoverability.",
    icon: Code,
    image: aiCodingImg,
    color: "text-emerald-400"
  },
  {
    id: "growth",
    title: "AI-Powered Growth & SEO",
    description: "Rank higher, get found by AI search engines, and attract more customers — with SEO and content strategies built for the AI era.",
    icon: BrainCircuit,
    image: aiMarketingImg,
    color: "text-rose-400"
  }
];

export function Services() {
  const [, setLocation] = useLocation();

  return (
    <section id="services" className="py-24 relative overflow-hidden bg-background">
      <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
      
      <div className="container mx-auto px-6">
        <div className="mb-16 max-w-2xl">
          <h2 className="text-3xl md:text-5xl font-bold font-heading mb-6">
            Services <span className="text-muted-foreground">/</span> <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-white to-white/50">
              Everything Your Business Needs to Stay Secure and Grow Online
            </span>
          </h2>
          <p className="text-muted-foreground text-lg">
            From cybersecurity and cloud infrastructure to SEO and AI readiness — we handle the tech so you can focus on your business.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {services.map((service, index) => (
            <motion.div
              key={service.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
              className="group relative"
            >
              <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              
              <div className="glass-panel h-full rounded-2xl overflow-hidden p-1 flex flex-col hover:border-primary/50 transition-colors duration-500">
                <div className="relative h-48 rounded-xl overflow-hidden mb-6 bg-black/50">
                  <img 
                    src={service.image} 
                    alt={`${service.title} - ${service.description.slice(0, 50)}`}
                    width={1408}
                    height={768}
                    loading="lazy"
                    className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-700 opacity-60 group-hover:opacity-100"
                  />
                  <div className="absolute top-4 left-4 p-2 bg-black/50 backdrop-blur-md rounded-lg border border-white/10">
                    <service.icon className={`w-6 h-6 ${service.color}`} aria-hidden="true" />
                  </div>
                </div>

                <div className="px-5 pb-8 flex-1 flex flex-col">
                  <h3 className="text-xl font-bold font-heading mb-3 text-white group-hover:text-primary transition-colors">
                    {service.title}
                  </h3>
                  <p className="text-muted-foreground text-sm leading-relaxed mb-6 flex-1">
                    {service.description}
                  </p>
                  
                  <button 
                    className="flex items-center text-sm font-medium text-white/70 group-hover:text-primary transition-colors uppercase tracking-wider"
                    onClick={() => setLocation(`/signup?service=${service.id}`)}
                    data-testid={`button-learn-more-${service.id}`}
                  >
                    Learn More <ArrowUpRight className="ml-2 w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
