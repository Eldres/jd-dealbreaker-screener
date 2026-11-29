export type Env = {
  anthropicApiKey: string;
};

export type FetchResult = { ok: true; html: string } | { ok: false; error: string };
