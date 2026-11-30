import { Link, useLocation } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  Bell,
  CalendarDays,
  Check,
  ChevronRight,
  Heart,
  House,
  Leaf,
  MapPin,
  Plus,
  ShieldCheck,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AppStateProvider, useAppState } from "./app-state";
const navItems = [
  { to: "/" as const, label: "Visão geral", icon: House },
  { to: "/rotina" as const, label: "Minha rotina", icon: CalendarDays },
  { to: "/explorar" as const, label: "Explorar", icon: MapPin },
];
export function Brand({ mobile = false }: { mobile?: boolean }) {
  return (
    <Link to="/" aria-label="Bem Estar início" className={`brand ${mobile ? "mobile-brand" : ""}`}>
      <span className="brand-symbol">
        <Plus />
      </span>
      <span>
        Bem Estar<span className="brand-dot">.</span>
      </span>
    </Link>
  );
}
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <AppStateProvider>
      <ShellContent>{children}</ShellContent>
    </AppStateProvider>
  );
}
function ShellContent({ children }: { children: ReactNode }) {
  const location = useLocation();
  const [notifications, setNotifications] = useState(false);
  const current = navItems.find((item) => item.to === location.pathname);
  const { tasks } = useAppState();
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Brand />
        <div className="workspace-label">SEU ESPAÇO DE CUIDADO</div>
        <nav className="side-nav" aria-label="Navegação principal">
          {navItems.map((item) => (
            <Link
              to={item.to}
              key={item.to}
              className={`nav-item ${location.pathname === item.to ? "active" : ""}`}
            >
              <item.icon />
              <span>{item.label}</span>
              {item.to === "/rotina" && (
                <span className="nav-count">{tasks.filter((t) => !t.done).length}</span>
              )}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <Heart size={17} className="mb-2 text-primary" />
            Pequenos cuidados.
            <br />
            Uma rotina com mais equilíbrio.
          </div>
          <div className="profile">
            <div className="avatar">VO</div>
            <div>
              <div className="text-xs font-medium">Seu espaço</div>
              <div className="mt-1 text-[10px] text-muted-foreground">Perfil de demonstração</div>
            </div>
            <ChevronRight size={14} className="ml-auto text-muted-foreground" />
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <Brand mobile />
          <div className="breadcrumb">
            <House />
            <span>Meu espaço</span>
            <ChevronRight />
            <strong>{current?.label ?? "Bem Estar"}</strong>
          </div>
          <div className="topbar-right">
            <span className="topbar-date">
              {new Date().toLocaleDateString("pt-BR", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </span>
            <div className="notification-wrap">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Ver lembretes"
                title="Ver lembretes"
                onClick={() => setNotifications(true)}
              >
                <Bell size={17} />
              </Button>
              <span className="notification-dot" />
            </div>
            <div className="avatar" aria-label="Perfil de demonstração">
              VO
            </div>
          </div>
        </header>
        <main className="content">
          {children}
          <footer className="footer">
            <span>
              <Leaf /> Feito para cuidar do que importa: você.
            </span>
            <span>
              <ShieldCheck /> Protótipo · Atividades de exemplo · Sem armazenamento
            </span>
          </footer>
        </main>
      </div>
      <NewTaskModal />
      {notifications && (
        <Modal title="Seus lembretes" onClose={() => setNotifications(false)}>
          <p className="subtitle">
            Você tem {tasks.filter((t) => !t.done).length} cuidados pendentes hoje.
          </p>
          <div className="mt-5 grid gap-4">
            {tasks
              .filter((t) => !t.done)
              .map((task) => (
                <div key={task.id} className="flex justify-between gap-4 border-b pb-3 text-xs">
                  <span>{task.title}</span>
                  <span className="text-muted-foreground">{task.time}</span>
                </div>
              ))}
          </div>
          <div className="dialog-actions">
            <Button onClick={() => setNotifications(false)}>
              Entendi <Check />
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement;
    ref.current?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "Tab") {
        const all = ref.current?.querySelectorAll<HTMLElement>("button, input, select, a[href]");
        const first = all?.[0];
        const last = all?.[all.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [onClose]);
  return (
    <div
      className="dialog-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="dialog-panel"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        ref={ref}
      >
        <div className="flex items-center justify-between gap-4">
          <h2>{title}</h2>
          <Button variant="ghost" size="icon" aria-label="Fechar" onClick={onClose}>
            <X />
          </Button>
        </div>
        {children}
      </div>
    </div>
  );
}
function NewTaskModal() {
  const { modalOpen, closeNew, add } = useAppState();
  if (!modalOpen) return null;
  return (
    <Modal title="Novo cuidado" onClose={closeNew}>
      <p className="subtitle">Um pequeno compromisso com seu bem-estar.</p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const title = String(data.get("title") ?? "").trim();
          if (!title) return;
          add({
            title,
            time: String(data.get("time")),
            category: String(data.get("category")),
            detail: "Adicionado por você",
          });
          closeNew();
        }}
      >
        <label className="field">
          O que você quer cuidar?
          <input
            name="title"
            required
            maxLength={90}
            placeholder="Ex.: Fazer uma pausa para caminhar"
          />
        </label>
        <div className="grid grid-cols-2 gap-4">
          <label className="field">
            Horário
            <input name="time" type="time" required defaultValue="15:00" />
          </label>
          <label className="field">
            Categoria
            <select name="category">
              <option>Bem-estar</option>
              <option>Hidratação</option>
              <option>Saúde</option>
            </select>
          </label>
        </div>
        <p className="mt-4 text-[10px] leading-relaxed text-muted-foreground">
          Neste protótipo, os cuidados ficam disponíveis somente durante esta visita.
        </p>
        <div className="dialog-actions">
          <Button type="button" variant="outline" onClick={closeNew}>
            Cancelar
          </Button>
          <Button type="submit">
            Adicionar cuidado <Plus />
          </Button>
        </div>
      </form>
    </Modal>
  );
}
export function PageHeading({
  title,
  subtitle,
  eyebrow = "UM DIA DE CADA VEZ",
  action = true,
}: {
  title: string;
  subtitle: string;
  eyebrow?: string;
  action?: boolean;
}) {
  const { openNew } = useAppState();
  return (
    <>
      <div className="eyebrow">{eyebrow}</div>
      <div className="page-heading">
        <div>
          <h1>{title}</h1>
          <p className="subtitle">{subtitle}</p>
        </div>
        {action && (
          <Button onClick={openNew} className="primary-action">
            <Plus /> Novo cuidado
          </Button>
        )}
      </div>
    </>
  );
}
export function CarePanel() {
  return (
    <section className="care-panel">
      <div className="tiny-label">UM LEMBRETE GENTIL</div>
      <h3>
        Cuidar de você
        <br />
        também é prioridade.
      </h3>
      <p>Reserve um momento do dia para respirar, desacelerar e se ouvir.</p>
      <Link to="/explorar" className="text-link">
        Encontre seu equilíbrio <ArrowUpRight />
      </Link>
      <svg className="plant-art" viewBox="0 0 100 160" fill="none" aria-hidden="true">
        <path
          d="M48 160C49 117 43 74 61 28M49 122C25 120 13 103 16 87C35 88 47 101 49 122ZM49 105C75 102 89 83 85 64C65 67 53 84 49 105ZM51 79C30 73 24 57 30 44C47 49 54 60 51 79ZM57 50C75 46 84 29 77 14C61 22 56 34 57 50Z"
          stroke="currentColor"
          strokeWidth="1.3"
        />
        <path
          d="M49 122L25 99M49 105L77 77M51 79L35 53M57 50L73 25"
          stroke="currentColor"
          strokeWidth=".7"
        />
      </svg>
    </section>
  );
}
