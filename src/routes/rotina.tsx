import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar, TaskList } from "@/components/cuida/dashboard";
import { PageHeading } from "@/components/cuida/shell";
import { useAppState } from "@/components/cuida/app-state";
import { holidayOptions } from "@/lib/health-api";
export const Route = createFileRoute("/rotina")({
  head: () => ({
    meta: [
      { title: "Minha rotina — Bem Estar" },
      {
        name: "description",
        content: "Organize os cuidados diários e consulte feriados para planejar sua saúde.",
      },
      { property: "og:title", content: "Minha rotina — Bem Estar" },
      {
        property: "og:description",
        content: "Cuidados diários e feriados nacionais para uma rotina equilibrada.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Routine,
});
function Routine() {
  const { tasks } = useAppState();
  const completed = tasks.filter((t) => t.done).length;
  const today = new Date();
  const year = today.getFullYear();
  const { data, isPending, isError, refetch } = useQuery(holidayOptions(year));
  const holidays = data?.filter((h) => h.date >= today.toLocaleDateString("en-CA")).slice(0, 5);
  return (
    <>
      <PageHeading
        title="Minha rotina"
        subtitle="Pequenos hábitos, repetidos com carinho, transformam o seu dia."
        eyebrow="SEU CUIDADO, NO SEU TEMPO"
      />
      <div className="notice flex items-center gap-3">
        <CalendarDays size={20} />
        <span>
          {completed} de {tasks.length} cuidados concluídos hoje.{" "}
          {completed === tasks.length ? "Você cuidou de tudo por hoje!" : "Continue no seu ritmo."}
        </span>
      </div>
      <div className="dashboard-grid">
        <section>
          <div className="section-title">
            <h2>Cuidados de hoje</h2>
            <span className="text-xs text-muted-foreground">
              {today.toLocaleDateString("pt-BR", { day: "numeric", month: "long" })}
            </span>
          </div>
          <TaskList />
          <section className="mt-8">
            <div className="section-title">
              <h2>Planeje suas pausas</h2>
              <a
                href="https://brasilapi.com.br/"
                target="_blank"
                rel="noreferrer"
                className="text-link"
              >
                BrasilAPI <ExternalLink />
              </a>
            </div>
            <p className="subtitle">
              Feriados nacionais de {year} para organizar seus próximos cuidados.
            </p>
            {isPending && (
              <p className="subtitle" role="status">
                Consultando os feriados…
              </p>
            )}
            {isError && (
              <div className="mt-5">
                <p className="subtitle">A BrasilAPI não respondeu à consulta de feriados.</p>
                <Button variant="link" onClick={() => refetch()}>
                  Tentar novamente
                </Button>
              </div>
            )}
            {data && (
              <div className="holiday-list">
                {holidays?.length ? (
                  holidays.map((holiday) => (
                    <div className="holiday-row" key={holiday.date}>
                      <span>{holiday.name}</span>
                      <span className="shrink-0 text-muted-foreground">
                        {new Date(`${holiday.date}T12:00:00`).toLocaleDateString("pt-BR", {
                          day: "2-digit",
                          month: "short",
                        })}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="subtitle">Não há mais feriados nacionais neste ano.</p>
                )}
              </div>
            )}
          </section>
        </section>
        <aside>
          <Calendar />
          <div className="mt-7 border-t pt-6">
            <h2 className="text-base font-medium">O seu ritmo importa</h2>
            <p className="subtitle">
              Uma pausa para água, uma caminhada ou alguns minutos de descanso também são formas de
              cuidar de você.
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
