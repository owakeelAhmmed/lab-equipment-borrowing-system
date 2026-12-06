import type { NextFunction, Request, Response } from "express";

/**
 * Logs HTTP method, path, status code, and duration without recording
 * request bodies, cookies, or authorization headers.
 */
export function requestLogger(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const start = Date.now();

  res.on("finish", () => {
    const durationMs = Date.now() - start;
    console.log(
      `[http] ${req.method} ${req.originalUrl} ${res.statusCode} ${durationMs}ms`,
    );
  });

  next();
}
