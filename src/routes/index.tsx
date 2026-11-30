import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/components/cuida/dashboard";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Bem Estar — Seu bem-estar começa hoje" },
      {
        name: "description",
        content: "Acompanhe seus cuidados, sua agenda e o clima para uma rotina mais saudável.",
      },
      { property: "og:title", content: "Bem Estar — Seu bem-estar começa hoje" },
      {
        property: "og:description",
        content: "Seus cuidados e compromissos de saúde em um só lugar.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});
