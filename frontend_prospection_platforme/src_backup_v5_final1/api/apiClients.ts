export type ApiError = { status: number; message: string };

function wait(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export const apiClient = {
  async get<T>(fn: () => T, ms = 350): Promise<T> {
    await wait(ms);
    return fn();
  },

  async post<T>(fn: () => T, ms = 450): Promise<T> {
    await wait(ms);
    return fn();
  },

  async patch<T>(fn: () => T, ms = 450): Promise<T> {
    await wait(ms);
    return fn();
  },
};