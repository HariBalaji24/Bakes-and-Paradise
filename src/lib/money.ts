// All amounts are integer paise. 100 paise = ₹1.
const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatINR(paise: number) {
  return inr.format(Math.round(paise) / 100);
}

export const rupees = (r: number) => Math.round(r * 100);
