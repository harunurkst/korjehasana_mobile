import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { handleMock } from './handlers';

const NETWORK_DELAY_MS = 300;

export const mockAdapter: AxiosAdapter = (config: InternalAxiosRequestConfig) => {
  const data =
    typeof config.data === 'string' && config.data.length > 0
      ? safeParse(config.data)
      : config.data;

  return new Promise<AxiosResponse>((resolve, reject) => {
    setTimeout(() => {
      try {
        const result = handleMock({
          method: config.method ?? 'get',
          url: config.url ?? '',
          params: config.params,
          data,
        });
        const response: AxiosResponse = {
          status: result.status,
          statusText: result.status >= 400 ? 'Error' : 'OK',
          headers: { 'content-type': 'application/json' },
          config,
          data: result.data,
          request: null,
        };
        if (result.status >= 400) {
          const error: any = new Error('Mock error');
          error.config = config;
          error.response = response;
          error.isAxiosError = true;
          reject(error);
        } else {
          resolve(response);
        }
      } catch (e) {
        reject(e);
      }
    }, NETWORK_DELAY_MS);
  });
};

function safeParse(s: string): unknown {
  try {
    return JSON.parse(s);
  } catch {
    return s;
  }
}
