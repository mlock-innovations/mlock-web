export type Sleep = (ms: number) => Promise<void>;

/** Waits for the given time. Tests pass in a fake that returns at once. */
export const sleep: Sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
