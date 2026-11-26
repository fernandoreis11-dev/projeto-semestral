import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Clock3,
  Droplets,
  ExternalLink,
  Leaf,
  Plus,
  Sun,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { weatherOptions } from "@/lib/health-api";
import { useAppState } from "./app-state";
import { CarePanel, Modal, PageHeading } from "./shell";
export function Summary() {
  const { tasks } = useAppState();
  const completed = tasks.filter((t) => t.done).length;
  return (
    <div className="summary-grid">
      <article className="summary-card">
        <div className="summary-top">
          <span>Cuidados de hoje</span>
          <span className="icon-tile">
            <HeartIcon />
          </span>
        </div>
        <div className="metric">
          {tasks.length.toString().padStart(2, "0")} <small>cuidados</small>
        </div>
        <div className="metric-foot">
          <Clock3 />
          {tasks.length - completed} aguardando seu cuidado
        </div>
      </article>
      <article className="summary-card">
        <div className="summary-top">
          <span>Já concluídos</span>
          <span className="icon-tile peach">
            <CircleCheck />
          </span>
        </div>
        <div className="metric">
          {completed.toString().padStart(2, "0")} <small>de {tasks.length}</small>
        </div>
        <div className="metric-foot">
          <ArrowUpRight />
          Cada passo faz a diferença
        </div>
      </article>
      <article className="summary-card">
        <div className="summary-top">
          <span>Próxima consulta</span>
          <span className="icon-tile lilac">
            <CalendarDays />
          </span>
        </div>
        <div className="metric">
          30 <small>novembro</small>
        </div>
        <div className="metric-foot">
          <Clock3 />
          Clínico geral · 09:30
        </div>
      </article>
    </div>
  );
}
function HeartIcon() {
  return <Leaf />;
}
export function TaskList() {
  const { tasks, toggle } = useAppState();
  const [tab, setTab] = useState("all");
  const visible = tasks.filter(
    (task) => tab === "all" || (tab === "done" ? task.done : !task.done),
  );
  return (
    <div className="agenda">
      <div className="agenda-tabs" role="tablist" aria-label="Filtrar cuidados">
        {[
          { id: "all", title: "Todos", count: tasks.length },
          { id: "pending", title: "Pendentes", count: tasks.filter((t) => !t.done).length },
          { id: "done", title: "Concluídos", count: tasks.filter((t) => t.done).length },
        ].map((item) => (
          <Button
            key={item.id}
            variant="ghost"
            role="tab"
            aria-selected={tab === item.id}
            className={tab === item.id ? "selected" : ""}
            onClick={() => setTab(item.id)}
          >
            {item.title}
            <span className="tab-total">{item.count}</span>
          </Button>
        ))}
      </div>
      {visible.map((task) => (
        <div key={task.id} className={`task ${task.done ? "done" : ""}`}>
          <Button
            variant="ghost"
            className={`task-check ${task.done ? "done" : ""}`}
            aria-label={`${task.done ? "Reabrir" : "Concluir"} ${task.title}`}
            aria-pressed={task.done}
            onClick={() => toggle(task.id)}
          >
            {task.done && <Check />}
          </Button>
          <div className="task-info">
            <div className="task-title">{task.title}</div>
            <div className="task-meta">
              <Clock3 />
              {task.time}
              <span>·</span>
              {task.detail}
            </div>
          </div>
          <span
            className={`task-tag ${task.category === "Saúde" ? "lilac" : task.category === "Hidratação" ? "peach" : ""}`}
          >
            {task.category}
          </span>
        </div>
      ))}
      {visible.length === 0 && (
        <div className="empty-state">Nenhum cuidado por aqui. Um momento para respirar.</div>
      )}
    </div>
  );
}
export function Calendar() {
  const today = new Date();
  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(today.getDate());
  const first = (new Date(month.getFullYear(), month.getMonth(), 1).getDay() + 6) % 7;
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const isTodayMonth =
    month.getMonth() === today.getMonth() && month.getFullYear() === today.getFullYear();
  return (
    <section className="calendar-section" aria-label="Calendário">
      <div className="calendar-header">
        <h3>{month.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}</h3>
        <div className="calendar-controls">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Mês anterior"
            onClick={() => {
              setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1));
              setSelected(0);
            }}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Próximo mês"
            onClick={() => {
              setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1));
              setSelected(0);
            }}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
      <div className="calendar-grid">
        {["S", "T", "Q", "Q", "S", "S", "D"].map((day, index) => (
          <span className="weekday" key={index}>
            {day}
          </span>
        ))}
        {Array.from({ length: first }, (_, i) => (
          <span key={`blank${i}`} />
        ))}
        {Array.from({ length: days }, (_, i) => (
          <Button
            variant="ghost"
            key={i + 1}
            aria-label={`${i + 1} de ${month.toLocaleDateString("pt-BR", { month: "long" })}`}
            aria-pressed={selected === i + 1}
            className={`calendar-day ${isTodayMonth && today.getDate() === i + 1 ? "current" : ""} ${selected === i + 1 ? "picked" : ""} ${month.getMonth() === 10 && i + 1 === 30 ? "has-event" : ""}`}
            onClick={() => setSelected(i + 1)}
          >
            {i + 1}
          </Button>
        ))}
      </div>
      <div className="calendar-legend">
        <span />
        {selected
          ? `${selected} ${month.toLocaleDateString("pt-BR", { month: "short" })} · ${month.getMonth() === 10 && selected === 30 ? "Consulta às 09:30" : isTodayMonth && selected === today.getDate() ? "Seus cuidados de hoje" : "Nenhum compromisso"}`
          : "Selecione um dia"}
      </div>
    </section>
  );
}
export function Weather() {
  const { data, isPending, isError, refetch } = useQuery(weatherOptions);
  return (
    <section className="weather-strip">
      <Sun className="weather-icon" />
      <div>
        <h3>
          {data
            ? `${Math.round(data.current.temperature_2m)}° em São Paulo`
            : isPending
              ? "Consultando o clima em São Paulo…"
              : "Clima indisponível"}
        </h3>
        <p>
          {data
            ? `Umidade de ${data.current.relative_humidity_2m}%. Leve água com você e cuide da sua hidratação.`
            : isError
              ? "O Open-Meteo não respondeu."
              : "Um olhar para o tempo antes de começar o dia."}
        </p>
      </div>
      {isError ? (
        <Button variant="link" size="sm" onClick={() => refetch()}>
          Tentar novamente
        </Button>
      ) : (
        <a className="api-source" href="https://open-meteo.com/" target="_blank" rel="noreferrer">
          Open-Meteo <ExternalLink />
        </a>
      )}
    </section>
  );
}
export function Dashboard() {
  const [appointment, setAppointment] = useState(false);
  const { openNew } = useAppState();
  return (
    <>
      <PageHeading
        title="Seu bem-estar começa hoje."
        subtitle="Organize seus cuidados e abra espaço para uma rotina mais leve."
      />
      <Summary />
      <div className="dashboard-grid">
        <div>
          <div className="section-title">
            <h2>Seus cuidados de hoje</h2>
            <Link to="/rotina" className="text-link">
              Ver minha rotina <ArrowRight />
            </Link>
          </div>
          <TaskList />
          <section className="next-visit">
            <div className="section-title">
              <h2>Na sua agenda</h2>
              <CalendarDays size={16} className="text-muted-foreground" />
            </div>
            <div className="appointment">
              <div className="date-tile">
                <span>NOV</span>
                <strong>30</strong>
              </div>
              <div className="flex-1">
                <h3>Consulta de rotina</h3>
                <p>Clínico geral · 09:30 às 10:00</p>
                <p className="flex items-center gap-1">
                  <MapPinIcon />
                  Unidade de saúde · Exemplo
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Ver consulta de rotina"
                onClick={() => setAppointment(true)}
              >
                <ArrowUpRight />
              </Button>
            </div>
          </section>
        </div>
        <aside className="right-column">
          <Calendar />
          <CarePanel />
        </aside>
      </div>
      <Weather />
      {appointment && (
        <Modal title="Consulta de rotina" onClose={() => setAppointment(false)}>
          <p className="subtitle">Compromisso ilustrativo do protótipo.</p>
          <div className="mt-6 grid gap-4 text-sm">
            <p>30 de novembro de 2026 · 09:30 às 10:00</p>
            <p>Clínico geral · Unidade de saúde</p>
            <p className="text-xs text-muted-foreground">
              Leve um documento, seu cartão de saúde e os últimos exames.
            </p>
          </div>
          <div className="dialog-actions">
            <Button
              onClick={() => {
                setAppointment(false);
                openNew();
              }}
            >
              <Plus /> Criar um lembrete
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
function MapPinIcon() {
  return (
    <svg
      width="10"
      height="10"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}
