const SENSITIVE_PATTERNS = [
  /AIza[0-9A-Za-z\-_]{20,}/g,
  /Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi,
  /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g,
];

export function redactSensitiveText(input: string): string {
  let out = input;
  for (const pattern of SENSITIVE_PATTERNS) {
    out = out.replace(pattern, '[REDACTED]');
  }
  return out;
}

export const logger = {
  info(message: string, meta?: Record<string, unknown>): void {
    const line = meta ? `${message} ${JSON.stringify(meta)}` : message;
    console.info(`[SmogShield] ${redactSensitiveText(line)}`);
  },
  warn(message: string, meta?: Record<string, unknown>): void {
    const line = meta ? `${message} ${JSON.stringify(meta)}` : message;
    console.warn(`[SmogShield WARN] ${redactSensitiveText(line)}`);
  },
  error(message: string, err?: unknown): void {
    const detail =
      err instanceof Error ? err.message : typeof err === 'string' ? err : 'Unexpected error';
    console.error(`[SmogShield ERROR] ${redactSensitiveText(message)}: ${redactSensitiveText(detail)}`);
  },
};
