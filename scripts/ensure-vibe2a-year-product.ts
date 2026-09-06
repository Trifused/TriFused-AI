import { getUncachableStripeClient } from "../server/stripeClient";

const PRODUCT_NAME = "Vibe2A 1 Year";
const PRICE_AMOUNT = 1267;

async function ensureVibe2AOneYearProduct() {
  const stripe = await getUncachableStripeClient();
  const matchingProducts = await stripe.products.search({
    query: `name:'${PRODUCT_NAME}'`,
    limit: 20,
  });

  let product = matchingProducts.data.find(
    (candidate) =>
      candidate.active &&
      candidate.metadata?.tag === "vibe2a" &&
      candidate.metadata?.campaign === "1year",
  );

  if (!product) {
    product = await stripe.products.create({
      name: PRODUCT_NAME,
      description: "One year of Vibe2A site scans and scheduled reporting.",
      metadata: {
        tag: "vibe2a",
        campaign: "1year",
        product_type: "subscription",
      },
    });
  }

  const prices = await stripe.prices.list({
    product: product.id,
    active: true,
    limit: 100,
  });
  const yearlyPrice = prices.data.find(
    (price) =>
      price.unit_amount === PRICE_AMOUNT &&
      price.currency === "usd" &&
      price.recurring?.interval === "year",
  );

  const price =
    yearlyPrice ??
    (await stripe.prices.create({
      product: product.id,
      unit_amount: PRICE_AMOUNT,
      currency: "usd",
      recurring: { interval: "year" },
      metadata: {
        campaign: "1year",
        product_type: "subscription",
      },
    }));

  console.log(`Vibe2A one-year product ready: ${product.id}`);
  console.log(`Vibe2A one-year price ready: ${price.id}`);
}

ensureVibe2AOneYearProduct().catch((error) => {
  console.error("Failed to ensure Vibe2A one-year product:", error);
  process.exitCode = 1;
});