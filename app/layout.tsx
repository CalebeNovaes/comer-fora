import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
});

export const metadata: Metadata = {
  title: "iFood Comer Fora — Inteligência de Salão & Shoppings",
  description: "Plataforma B2B2C com IA, guardrails de margem, anticanibalização e Giftback pós-consumo.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={jakarta.variable}>
      <body className="font-sans antialiased bg-[#F7F7F8] text-[#1A1A1A] selection:bg-[#EA1D2C] selection:text-white">
        {children}
      </body>
    </html>
  );
}
