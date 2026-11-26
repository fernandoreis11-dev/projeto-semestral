import { describe, it, expect, vi, afterEach } from "vitest";
import { normalizeCep, findAddress } from "./health-api";
afterEach(() => vi.unstubAllGlobals());
describe("Consulta de CEP", () => {
  it("normaliza o CEP sem alterar os oito números", () => {
    expect(normalizeCep("01001-000")).toBe("01001000");
  });
  it("rejeita CEP incompleto antes de consultar", async () => {
    await expect(findAddress("123")).rejects.toThrow("8 números");
  });
  it("retorna o endereço consultado no ViaCEP", async () => {
    const data = {
      cep: "01001-000",
      logradouro: "Praça da Sé",
      bairro: "Sé",
      localidade: "São Paulo",
      uf: "SP",
    };
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => data });
    vi.stubGlobal("fetch", fetchMock);
    expect(await findAddress("01001-000")).toEqual(data);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://viacep.com.br/ws/01001000/json/",
      expect.anything(),
    );
  });
  it("não apresenta CEP inexistente como endereço válido", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: true, json: async () => ({ erro: true }) }),
    );
    await expect(findAddress("00000000")).rejects.toThrow("não encontrado");
  });
});
