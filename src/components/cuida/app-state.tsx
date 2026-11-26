import { createContext, useContext, useState, type ReactNode } from "react";
export interface Task {
  id: string;
  title: string;
  time: string;
  detail: string;
  category: string;
  done: boolean;
}
const initialTasks: Task[] = [
  {
    id: "1",
    title: "Caminhada da manhã",
    time: "07:00",
    detail: "30 minutos · Ao ar livre",
    category: "Bem-estar",
    done: true,
  },
  {
    id: "2",
    title: "Beber um copo de água",
    time: "10:00",
    detail: "Uma pausa para se hidratar",
    category: "Hidratação",
    done: false,
  },
  {
    id: "3",
    title: "Pausa para alongamento",
    time: "14:00",
    detail: "10 minutos · No trabalho",
    category: "Bem-estar",
    done: false,
  },
  {
    id: "4",
    title: "Organizar exames de rotina",
    time: "16:00",
    detail: "Separar os últimos resultados",
    category: "Saúde",
    done: false,
  },
];
interface AppState {
  tasks: Task[];
  toggle: (id: string) => void;
  add: (task: Omit<Task, "id" | "done">) => void;
  openNew: () => void;
  modalOpen: boolean;
  closeNew: () => void;
}
const StateContext = createContext<AppState | null>(null);
export function AppStateProvider({ children }: { children: ReactNode }) {
  const [tasks, setTasks] = useState(initialTasks);
  const [modalOpen, setModalOpen] = useState(false);
  return (
    <StateContext.Provider
      value={{
        tasks,
        toggle: (id) =>
          setTasks((items) =>
            items.map((item) => (item.id === id ? { ...item, done: !item.done } : item)),
          ),
        add: (task) =>
          setTasks((items) =>
            [...items, { ...task, id: crypto.randomUUID(), done: false }].sort((a, b) =>
              a.time.localeCompare(b.time),
            ),
          ),
        openNew: () => setModalOpen(true),
        modalOpen,
        closeNew: () => setModalOpen(false),
      }}
    >
      {children}
    </StateContext.Provider>
  );
}
export function useAppState() {
  const state = useContext(StateContext);
  if (!state) throw new Error("Provider ausente");
  return state;
}
