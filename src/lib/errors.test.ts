import { describe, expect, it } from "vite-plus/test";
import { AppErrorCode, ERROR_MESSAGES, resolveSafeErrorMessage } from "@/lib/errors";

describe("resolveSafeErrorMessage", () => {
  it("resolves known error codes to safe user-facing messages", () => {
    expect(resolveSafeErrorMessage(AppErrorCode.NOT_FOUND, 404)).toBe(
      ERROR_MESSAGES[AppErrorCode.NOT_FOUND],
    );
  });

  it("falls back to HTTP status message for unknown codes", () => {
    expect(resolveSafeErrorMessage("unknown_code", 503)).toBe(
      ERROR_MESSAGES[AppErrorCode.DEPENDENCY_UNAVAILABLE],
    );
  });

  it("returns fallback when both code and status are missing", () => {
    expect(resolveSafeErrorMessage(undefined, undefined, "Custom fallback")).toBe(
      "Custom fallback",
    );
  });
});
