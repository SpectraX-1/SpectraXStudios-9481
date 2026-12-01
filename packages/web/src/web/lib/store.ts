export const mediaURL = (ref?: string) =>
  !ref ? "" : ref.startsWith("/") ? ref : `/api/media/${ref}`;
export const cash = (cents: number, currency = "USD") =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: cents % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(cents / 100);
export const categories = [
  "T-shirts",
  "Hoodies",
  "Sweatshirts",
  "Jackets",
  "Pants",
  "Shorts",
  "Accessories",
];
export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
