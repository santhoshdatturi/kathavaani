import { toast } from "sonner";
import { ApiError } from "@/lib/api";
import { AppErrorCode, ERROR_MESSAGES } from "@/lib/errors";

export function isModalOpen(): boolean {
  return typeof document !== "undefined" && document.querySelector("dialog[open]") !== null;
}

export function getSafeErrorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : ERROR_MESSAGES[AppErrorCode.REQUEST_FAILED];
}

export function showSafeMutationError(error: unknown) {
  if (isModalOpen()) {
    return;
  }
  toast.error(getSafeErrorMessage(error));
}
