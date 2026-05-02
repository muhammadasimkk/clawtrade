import pino from "pino";

export interface LogContext {
  service: string;
  request_id?: string;
  correlation_id?: string;
}

export function createLogger(service: string) {
  return pino({
    level: process.env.LOG_LEVEL ?? "info",
    base: { service },
    timestamp: pino.stdTimeFunctions.isoTime,
    formatters: {
      level(label) {
        return { level: label };
      }
    }
  });
}

export function childLogger(
  logger: ReturnType<typeof createLogger>,
  context: LogContext
) {
  return logger.child(context);
}
