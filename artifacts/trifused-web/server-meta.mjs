const VIBE2A_HOSTS = new Set(["vibe2a.com", "www.vibe2a.com"]);

const VIBE2A_META = {
  title: "Vibe2A | Free Website Grader — SEO, Security & AI Readiness Score",
  description:
    "Free website SEO grader with AI readiness score. Get your site health, performance grade, security audit and actionable fixes in 30 seconds.",
  canonical: "https://vibe2a.com/",
  image: "https://vibe2a.com/vibe2a-og-image.jpg",
  icon: "/vibe2a-icon.png",
};

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function setMeta(html, attribute, name, content) {
  const escaped = escapeHtml(content);
  const pattern = new RegExp(
    `<meta\\s+${attribute}=["']${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["'][^>]*>`,
    "i",
  );
  const tag = `<meta ${attribute}="${name}" content="${escaped}" />`;
  return pattern.test(html)
    ? html.replace(pattern, tag)
    : html.replace("</head>", `  ${tag}\n  </head>`);
}

function setLink(html, rel, href, type) {
  const pattern = new RegExp(`<link\\s+rel=["']${rel}["'][^>]*>`, "i");
  const typeAttribute = type ? ` type="${type}"` : "";
  const tag = `<link rel="${rel}"${typeAttribute} href="${escapeHtml(href)}" />`;
  return pattern.test(html)
    ? html.replace(pattern, tag)
    : html.replace("</head>", `  ${tag}\n  </head>`);
}

export function normalizeHostname(hostHeader = "") {
  return hostHeader.split(",")[0].trim().toLowerCase().split(":")[0];
}

export function isVibe2ARequest(hostHeader, pathname) {
  const hostname = normalizeHostname(hostHeader);
  return VIBE2A_HOSTS.has(hostname) && (pathname === "/" || pathname === "/vibe2a");
}

export function applyVibe2AMetadata(html) {
  let output = html.replace(
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapeHtml(VIBE2A_META.title)}</title>`,
  );

  output = setMeta(output, "name", "description", VIBE2A_META.description);
  output = setMeta(output, "property", "og:title", VIBE2A_META.title);
  output = setMeta(output, "property", "og:description", VIBE2A_META.description);
  output = setMeta(output, "property", "og:type", "website");
  output = setMeta(output, "property", "og:site_name", "Vibe2A");
  output = setMeta(output, "property", "og:url", VIBE2A_META.canonical);
  output = setMeta(output, "property", "og:image", VIBE2A_META.image);
  output = setMeta(output, "property", "og:image:secure_url", VIBE2A_META.image);
  output = setMeta(output, "property", "og:image:type", "image/jpeg");
  output = setMeta(output, "property", "og:image:width", "1536");
  output = setMeta(output, "property", "og:image:height", "1024");
  output = setMeta(output, "property", "og:image:alt", "Vibe2A free website grader");
  output = setMeta(output, "name", "twitter:card", "summary_large_image");
  output = setMeta(output, "name", "twitter:title", VIBE2A_META.title);
  output = setMeta(output, "name", "twitter:description", VIBE2A_META.description);
  output = setMeta(output, "name", "twitter:image", VIBE2A_META.image);
  output = setMeta(output, "name", "twitter:image:alt", "Vibe2A free website grader");
  output = setLink(output, "canonical", VIBE2A_META.canonical);
  output = setLink(output, "icon", VIBE2A_META.icon, "image/png");
  output = setLink(output, "apple-touch-icon", VIBE2A_META.icon);

  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Vibe2A",
    url: VIBE2A_META.canonical,
    image: VIBE2A_META.image,
    description: VIBE2A_META.description,
    applicationCategory: "SEO Tool",
    operatingSystem: "Any",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
    },
    provider: {
      "@type": "Organization",
      name: "TriFused",
      url: "https://trifused.com",
    },
  });

  output = output.replace(
    /<script\s+type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi,
    "",
  );
  output = output.replace(
    "</head>",
    `  <script type="application/ld+json">${jsonLd}</script>\n  </head>`,
  );
  output = output.replace(
    /(<h1\s+id=["']seo-h1["'][^>]*>)[\s\S]*?(<\/h1>)/i,
    "$1Vibe2A — Free Website Grader for SEO, Security and AI Readiness$2",
  );

  return output;
}
