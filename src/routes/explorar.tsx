import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowUpRight, ExternalLink, MapPin, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeading, CarePanel } from "@/components/cuida/shell";
import { findAddress } from "@/lib/health-api";
export const Route = createFileRoute("/explorar")({
  head: () => ({
    meta: [
      { title: "Explorar — Bem Estar" },
      {
        name: "description",
        content: "Consulte um endereço pelo CEP e encontre contatos de emergência.",
      },
      { property: "og:title", content: "Explorar — Bem Estar" },
      {
        property: "og:description",
        content: "Endereços e contatos úteis para apoiar seus cuidados.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Explore,
});
function Explore() {
  const [cep, setCep] = useState("");
  const lookup = useMutation({ mutationFn: findAddress });
  return (
    <>
      <PageHeading
        title="Cuidado também é estar perto."
        subtitle="Endereços e contatos úteis para facilitar o seu dia."
        eyebrow="EXPLORE POSSIBILIDADES"
        action={false}
      />
      <div className="search-layout">
        <section>
          <div className="section-title">
            <h2 className="flex items-center gap-2">
              <MapPin size={18} /> Consulte um endereço
            </h2>
            <a href="https://viacep.com.br" target="_blank" rel="noreferrer" className="text-link">
              ViaCEP <ExternalLink />
            </a>
          </div>
          <p className="subtitle">Confira o endereço pelo CEP antes de sair para sua consulta.</p>
          <form
            className="search-form"
            onSubmit={(event) => {
              event.preventDefault();
              lookup.mutate(cep);
            }}
          >
            <label className="sr-only" htmlFor="cep">
              CEP
            </label>
            <input
              id="cep"
              className="search-input"
              value={cep}
              onChange={(event) => {
                const value = event.target.value.replace(/\D/g, "").slice(0, 8);
                setCep(value.length > 5 ? `${value.slice(0, 5)}-${value.slice(5)}` : value);
              }}
              placeholder="Digite o CEP"
              inputMode="numeric"
              autoComplete="postal-code"
              required
              pattern="[0-9]{5}-?[0-9]{3}"
              title="Informe os 8 números do CEP"
            />
            <Button type="submit" className="primary-action" disabled={lookup.isPending}>
              <Search />
              {lookup.isPending ? "Buscando…" : "Buscar endereço"}
            </Button>
          </form>
          {lookup.isError && (
            <p role="alert" className="text-sm text-destructive">
              {lookup.error.message}
            </p>
          )}
          {lookup.data && !lookup.isPending && !lookup.isError && (
            <div className="address-result" aria-live="polite">
              <span className="eyebrow">ENDEREÇO ENCONTRADO</span>
              <h3>{lookup.data.logradouro || "Endereço sem logradouro"}</h3>
              <p>
                {lookup.data.bairro} · {lookup.data.localidade} / {lookup.data.uf}
              </p>
              <p>CEP {lookup.data.cep}</p>
              <Button variant="outline" asChild className="mt-3">
                <a
                  target="_blank"
                  rel="noreferrer"
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lookup.data.logradouro} ${lookup.data.localidade} ${lookup.data.uf}`)}`}
                >
                  Abrir no mapa <ArrowUpRight />
                </a>
              </Button>
              <p className="mt-4 text-xs">A consulta de CEP não identifica unidades de saúde.</p>
            </div>
          )}
          <section className="emergency-section">
            <h2 className="text-base font-semibold">Contatos que cuidam</h2>
            <p className="subtitle">Em situações de emergência, procure ajuda imediatamente.</p>
            {[
              { name: "SAMU", detail: "Urgências e emergências médicas", number: "192" },
              { name: "Corpo de Bombeiros", detail: "Resgate e salvamento", number: "193" },
              { name: "CVV", detail: "Apoio emocional gratuito · 24 horas", number: "188" },
            ].map((item) => (
              <a
                className="emergency-item"
                href={`tel:${item.number}`}
                key={item.number}
                aria-label={`Ligar para ${item.name}, ${item.number}`}
              >
                <div>
                  <h3>{item.name}</h3>
                  <p>{item.detail}</p>
                </div>
                <strong>{item.number}</strong>
              </a>
            ))}
          </section>
        </section>
        <aside>
          <CarePanel />
          <div className="mt-7 border-t pt-5">
            <h3 className="text-sm font-medium">Informação com responsabilidade</h3>
            <p className="subtitle">
              O Bem Estar apoia sua organização pessoal. Não oferece diagnóstico nem substitui a
              orientação de profissionais de saúde.
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
