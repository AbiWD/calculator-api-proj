export type OperatorSymbol = "+" | "−" | "×" | "÷";
export type HttpMethod = "GET" | "POST" | "DELETE";

export interface HistoryEntry {
  id: number;
  expression: string;
  result: number;
  createdAt: string;
}

export interface ApiLog {
  method: HttpMethod;
  url: string;
  requestBody?: string;
  status: number | null;
  ok: boolean;
  responseBody: string;
}
