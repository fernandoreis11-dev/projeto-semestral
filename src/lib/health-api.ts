import { queryOptions } from "@tanstack/react-query";

export interface Weather {
  current: { temperature_2m: number; relative_humidity_2m: number };
  daily: { uv_index_max: number[] };
}
export interface Holiday {
  date: string;
  name: string;
  type: string;
}
export interface Address {
  cep: string;
  logradouro: string;
  bairro: string;
  localidade: string;
  uf: string;
  erro?: boolean;
}
async function getJson<T>(url: string): Promise<T> {
  const host = new URL(url).hostname;
  const source = host.includes("viacep") ? "ViaCEP" : host.includes("brasilapi") ? "BrasilAPI" : "Open-Meteo";
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error("Resposta indisponível");
    return await response.json() as T;
  } catch {
    throw new Error(`Não foi possível consultar ${source}. Tente novamente em instantes.`);
  }
}
export const weatherOptions = queryOptions({
  queryKey: ["weather"],
  queryFn: () =>
    getJson<Weather>(
      "https://api.open-meteo.com/v1/forecast?latitude=-23.55&longitude=-46.63&current=temperature_2m,relative_humidity_2m&daily=uv_index_max&timezone=America%2FSao_Paulo",
    ),
  staleTime: 600000,
  retry: 1,
});
export const holidayOptions = (year: number) =>
  queryOptions({
    queryKey: ["holidays", year],
    queryFn: () => getJson<Holiday[]>(`https://brasilapi.com.br/api/feriados/v1/${year}`),
    staleTime: 3600000,
    retry: 1,
  });
export function normalizeCep(value: string) {
  return value.replace(/\D/g, "");
}
export async function findAddress(cep: string) {
  const digits = normalizeCep(cep);
  if (digits.length !== 8) throw new Error("Informe um CEP com 8 números.");
  const address = await getJson<Address>(`https://viacep.com.br/ws/${digits}/json/`);
  if (address.erro) throw new Error("CEP não encontrado no ViaCEP. Confira os números.");
  return address;
}
