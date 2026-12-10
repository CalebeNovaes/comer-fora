import { approveDiscount, discountForCustomer, giftbackCents } from "../lib/guardrails";

const cantina = { cmv_percent: 32, min_margin_percent: 22, salon_discount_cap: 25 };
const sushi = { cmv_percent: 36, min_margin_percent: 48, salon_discount_cap: 20 };

console.log("Cantina, IA pede 40%:", approveDiscount(40, cantina));
console.log("Sushi, IA pede 40%:", approveDiscount(40, sushi));
console.log("Desconto de 20% para quem fez 0, 2 e 6 pedidos:", [0, 2, 6].map((n) => discountForCustomer(20, n)));
console.log("Giftback nota 5, ticket R$78 (centavos):", giftbackCents(5, 78, cantina));
