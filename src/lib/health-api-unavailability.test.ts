import { afterEach, describe, expect, it, vi } from 'vitest';
import { findAddress } from './health-api';
afterEach(() => vi.unstubAllGlobals());
describe('Falhas da fonte de endereços', () => {
  it('identifica o ViaCEP em português quando a conexão falha', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(findAddress('01001000')).rejects.toThrow('Não foi possível consultar ViaCEP');
  });
  it('identifica o ViaCEP quando a resposta HTTP falha', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }));
    await expect(findAddress('01001000')).rejects.toThrow('Não foi possível consultar ViaCEP');
  });
});
