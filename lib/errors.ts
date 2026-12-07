import type { ApiErrorCode } from "@/types";

/**
 * Generation error with a machine-readable code: the code selects the
 * user-facing text, the HTTP status and the `reason` value in analytics.
 */
export class WarpError extends Error {
  readonly code: ApiErrorCode;

  constructor(code: ApiErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "WarpError";
    this.code = code;
  }
}
