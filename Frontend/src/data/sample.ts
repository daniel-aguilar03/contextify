import { mapIssues } from "@/services/api";
import type { Severity } from "./types";

// A hand-authored checkout flow. Coordinates keep the small example readable at every zoom.
export const files = [
  ["app.ts", 106, 230, "Connects the checkout page to the order API."],
  ["cart.ts", 301, 92, "Collects items and applies discount codes."],
  ["orders.ts", 301, 230, "Creates orders and coordinates the payment and receipt."],
  ["account.ts", 301, 368, "Loads account preferences and shipping details."],
  ["pricing.ts", 499, 62, "Computes totals and applies the discount."],
  ["stock.ts", 499, 173, "Reserves available units for an order."],
  ["payment.ts", 499, 285, "Submits the charge and records the result."],
  ["receipt.ts", 499, 399, "Formats a receipt for the customer."],
  ["cache.ts", 694, 113, "Temporarily stores inventory and price lookups."],
  ["store.ts", 694, 230, "Persists orders, stock levels and payment references."],
  ["email.ts", 694, 350, "Sends order confirmations and receipts."],
] as const;

export const links = [
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 4],
  [2, 4],
  [2, 5],
  [2, 6],
  [2, 7],
  [3, 7],
  [4, 8],
  [5, 8],
  [5, 9],
  [6, 9],
  [7, 10],
];
export const palette: Record<Severity, string> = {
  red: "#ff838c",
  orange: "#ffb76c",
  yellow: "#f3da83",
  purple: "#ba9fff",
  green: "#55daba",
  gray: "#9aa5b4",
};
export const findings = mapIssues({
  issues_by_file: {
    "payment.ts": [
      {
        severity: "high",
        title: "A retry can charge twice",
        line: 42,
        description:
          "If the first request times out after the payment succeeds, a retry creates a second charge.",
        snippet: "await charge(total, card)",
        rule: "Pass the order ID as an idempotency key so the provider can recognize a retry.",
      },
    ],
    "stock.ts": [
      {
        severity: "high",
        title: "Two orders can claim the last item",
        line: 18,
        description: "Two customers can read the same stock count before either update finishes.",
        snippet: "if (qty > 0) await reserve(id)",
        rule: "Check availability and reserve the item in one atomic update.",
      },
    ],
    "pricing.ts": [
      {
        severity: "medium",
        title: "Totals can drift by a cent",
        line: 29,
        description:
          "Rounding each item separately can make the displayed total differ from the charge.",
        snippet: "sum += round(price * rate)",
        rule: "Calculate in minor currency units and apply a single documented rounding policy.",
      },
    ],
    "cart.ts": [
      {
        severity: "medium",
        title: "An empty cart breaks checkout",
        line: 14,
        description: "The reducer has no initial value, so removing the final item throws an exception.",
        snippet: "prices.reduce((a, b) => a + b)",
        rule: "Pass zero as the initial value and test the empty cart.",
      },
    ],
    "receipt.ts": [
      {
        severity: "low",
        title: "Dates depend on server locale",
        line: 31,
        description:
          "The same purchase may be printed with different date formats when servers use different locales.",
        snippet: "date.toLocaleDateString()",
        rule: "Use the customer’s locale and a consistent time zone.",
      },
    ],
  },
});
export const issueFor = (name: string) => findings.find((issue) => issue.file === name);
