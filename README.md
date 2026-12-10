# iFood Comer Fora — Protótipo Funcional (Case Gen AI Builder)

Protótipo full-stack desenvolvido para conectar o **Portal do Parceiro** e o **App do Cliente** na jornada de consumo presencial no salão, combinando recomendações com **Gemini AI** e **guardrails determinísticos** de margem (CMV) e anticanibalização.

- **Aplicação ao vivo (Vercel):** https://comer-fora-virid.vercel.app
- **Stack:** Next.js 16, TypeScript, Tailwind CSS, Supabase e Google Gemini API

## Funcionalidades Principais
1. **Portal do Parceiro:** Gestão de lojas, modos de check-in (Totem ou QR Code), campanhas com revisão humana (*human-in-the-loop*) e trava matemática de desconto máximo.
2. **App do Cliente:** Descoberta em tempo real por geolocalização, calendário de datas comemorativas com bloqueio de datas passadas, reserva de vagas, check-in auditado no servidor e Giftback pós-visita.
