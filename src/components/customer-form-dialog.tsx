import { useEffect, useId, useRef, useState, type ChangeEvent } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import {
  CameraIcon,
  CheckIcon,
  Loader2Icon,
  MicIcon,
  PlusIcon,
  SquareIcon,
  TruckIcon,
  UserPlusIcon,
  UsersIcon,
  XIcon,
} from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { CustomerAvatar } from "@/components/customer-avatar";
import { Button } from "@/components/ui/button";
import { useApi } from "@/hooks/use-api";
import { useAudioRecorder } from "@/hooks/use-audio-recorder";
import { useCreateCustomer, useUpdateCustomer } from "@/hooks/use-customers";
import { useCreateSupplier, useUpdateSupplier } from "@/hooks/use-suppliers";
import { ApiError, uploadFileToPresignedUrl } from "@/lib/api";
import { AppErrorCode, ERROR_MESSAGES } from "@/lib/errors";
import { getInitials } from "@/lib/format";
import { getSafeErrorMessage } from "@/lib/toast";
import {
  customerFormSchema,
  type CustomerFormValues,
  type Party,
} from "@/lib/validations/customer";

interface CustomerFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  partyKind?: "customer" | "supplier";
  customer?: Party;
  initialName?: string;
  initialPhone?: string;
  initialAliasesText?: string;
  onSaved?: (party: Party) => void;
}

export function NewPartyIcon({
  partyKind,
  className = "size-4",
}: {
  partyKind: "customer" | "supplier";
  className?: string;
}) {
  if (partyKind === "supplier") {
    return (
      <span
        className="relative mr-0.5 inline-flex shrink-0 items-center justify-center"
        aria-hidden="true"
      >
        <TruckIcon className={className} />
        <PlusIcon className="absolute -top-1 -right-1.5 size-2.5 stroke-[3]" />
      </span>
    );
  }
  return <UserPlusIcon className={className} aria-hidden="true" />;
}

function parseAliasesInput(raw: string): string[] {
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

const LIVE_BARS = [0.45, 0.85, 0.65, 1.0, 0.7] as const;

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function CustomerFormDialog({
  open,
  onOpenChange,
  partyKind = "customer",
  customer,
  initialName = "",
  initialPhone = "",
  initialAliasesText = "",
  onSaved,
}: CustomerFormDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const nameId = useId();
  const nameErrorId = useId();
  const phoneId = useId();
  const phoneErrorId = useId();
  const aliasesId = useId();
  const aliasesHelpId = useId();
  const photoInputId = useId();

  const api = useApi();
  const createCustomer = useCreateCustomer();
  const updateCustomer = useUpdateCustomer(customer?.id ?? "");
  const createSupplier = useCreateSupplier();
  const updateSupplier = useUpdateSupplier(customer?.id ?? "");

  const {
    isRecording,
    durationSeconds,
    audioLevel,
    audioBlob,
    recorderError,
    startRecording,
    stopRecording,
    clearRecording,
  } = useAudioRecorder();
  const awaitingVoiceRef = useRef(false);

  const [photoFileId, setPhotoFileId] = useState<string | null>(customer?.photo_file_id ?? null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [photoStatus, setPhotoStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [voiceFeedback, setVoiceFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const isSupplier = partyKind === "supplier";
  const entityLabel = isSupplier ? "supplier" : "customer";
  const isEditing = Boolean(customer);
  const activeSubmitMutation = isEditing
    ? isSupplier
      ? updateSupplier
      : updateCustomer
    : isSupplier
      ? createSupplier
      : createCustomer;
  const isSubmitting = activeSubmitMutation.isPending;

  const {
    control,
    register,
    handleSubmit,
    reset,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<CustomerFormValues>({
    resolver: zodResolver(customerFormSchema),
    mode: "onTouched",
    defaultValues: {
      name: customer?.name ?? initialName,
      phone: customer?.phone ?? initialPhone,
      aliasesText: customer?.aliases.join(", ") ?? initialAliasesText,
    },
  });
  const watchedName = useWatch({ control, name: "name" }) ?? "";
  const photoInputRef = useRef<HTMLInputElement>(null);

  function handleRemovePhoto() {
    setPhotoFileId(null);
    if (photoPreviewUrl) {
      URL.revokeObjectURL(photoPreviewUrl);
    }
    setPhotoPreviewUrl(null);
    setPhotoStatus(null);
    if (photoInputRef.current) {
      photoInputRef.current.value = "";
    }
  }

  const voiceFillMutation = useMutation({
    mutationFn: async (blob: Blob) => {
      const mimeType = blob.type || "audio/webm";
      const ext = mimeType.includes("mp4") ? "m4a" : "webm";
      const file = new File([blob], `party-voice.${ext}`, { type: mimeType });
      return api.extractPartyVoice(file, partyKind, {
        name: getValues("name"),
        phone: getValues("phone"),
        aliases: parseAliasesInput(getValues("aliasesText")),
      });
    },
    onSuccess: (res) => {
      clearRecording();
      if (res.action === "unknown" || !res.party_details) {
        setVoiceFeedback({
          type: "error",
          text:
            res.error_message ?? "Could not understand the details. Please speak clearly again.",
        });
        return;
      }
      const { name, phone, clear_phone, aliases_text } = res.party_details;
      const prevName = getValues("name").trim();
      const prevPhone = getValues("phone").trim();
      const prevAliases = getValues("aliasesText").trim();

      let didChange = false;

      if (name?.trim() && name.trim() !== prevName) {
        setValue("name", name.trim(), { shouldDirty: true, shouldValidate: true });
        didChange = true;
      }
      if (clear_phone && prevPhone !== "") {
        setValue("phone", "", { shouldDirty: true, shouldValidate: true });
        didChange = true;
      } else if (phone?.trim() && phone.trim() !== prevPhone) {
        setValue("phone", phone.trim(), { shouldDirty: true, shouldValidate: true });
        didChange = true;
      }
      if (aliases_text !== null && aliases_text.trim() !== prevAliases) {
        setValue("aliasesText", aliases_text.trim(), {
          shouldDirty: true,
          shouldValidate: true,
        });
        didChange = true;
      }

      setVoiceFeedback(
        didChange
          ? { type: "success", text: "Updated details from voice" }
          : { type: "error", text: "No changes detected from voice" },
      );
    },
    onError: (error: unknown) => {
      clearRecording();
      setVoiceFeedback({ type: "error", text: getSafeErrorMessage(error) });
    },
  });

  useEffect(() => {
    if (!awaitingVoiceRef.current || !audioBlob) {
      return;
    }
    awaitingVoiceRef.current = false;
    voiceFillMutation.mutate(audioBlob);
  }, [audioBlob, voiceFillMutation]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (open && !dialog.open) {
      reset({
        name: customer?.name ?? initialName,
        phone: customer?.phone ?? initialPhone,
        aliasesText: customer?.aliases.join(", ") ?? initialAliasesText,
      });
      setPhotoFileId(customer?.photo_file_id ?? null);
      setPhotoPreviewUrl(null);
      setPhotoStatus(null);
      setVoiceFeedback(null);
      awaitingVoiceRef.current = false;
      clearRecording();
      dialog.showModal();
    } else if (!open && dialog.open) {
      setVoiceFeedback(null);
      awaitingVoiceRef.current = false;
      stopRecording();
      clearRecording();
      dialog.close();
    }
  }, [
    clearRecording,
    customer,
    initialAliasesText,
    initialName,
    initialPhone,
    open,
    reset,
    stopRecording,
  ]);

  useEffect(() => {
    return () => {
      if (photoPreviewUrl) {
        URL.revokeObjectURL(photoPreviewUrl);
      }
    };
  }, [photoPreviewUrl]);

  function handleDialogClose() {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = "";
    }
    awaitingVoiceRef.current = false;
    stopRecording();
    clearRecording();
    onOpenChange(false);
  }

  function handleStartVoiceFill() {
    setVoiceFeedback(null);
    clearRecording();
    awaitingVoiceRef.current = false;
    void startRecording();
  }

  function handleStopVoiceFill() {
    awaitingVoiceRef.current = true;
    stopRecording();
  }

  function handleCancelVoiceFill() {
    awaitingVoiceRef.current = false;
    stopRecording();
    clearRecording();
  }

  async function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    setIsUploadingPhoto(true);
    setPhotoStatus(null);
    try {
      const upload = await api.createUploadUrl({
        filename: file.name,
        mimeType: file.type || "image/jpeg",
        scope: "uploads",
      });
      await uploadFileToPresignedUrl(upload.uploadUrl, file, undefined, file.type || "image/jpeg");
      setPhotoFileId(upload.fileId);
      if (photoPreviewUrl) {
        URL.revokeObjectURL(photoPreviewUrl);
      }
      setPhotoPreviewUrl(URL.createObjectURL(file));
      setPhotoStatus({ type: "success", text: "Photo attached" });
    } catch (error: unknown) {
      const message =
        error instanceof ApiError ? error.message : ERROR_MESSAGES[AppErrorCode.UPLOAD_FAILED];
      setPhotoStatus({ type: "error", text: message });
    } finally {
      setIsUploadingPhoto(false);
    }
  }

  function onSubmit(values: CustomerFormValues) {
    const payload = {
      name: values.name,
      phone: values.phone || null,
      aliases: parseAliasesInput(values.aliasesText),
      photo_file_id: photoFileId,
    };

    if (isEditing && customer) {
      const mutation = isSupplier ? updateSupplier : updateCustomer;
      mutation.mutate(payload, {
        onSuccess: (updated) => {
          onOpenChange(false);
          onSaved?.(updated);
          window.requestAnimationFrame(() => {
            toast.success(isSupplier ? "Supplier updated" : "Customer updated");
          });
        },
      });
      return;
    }

    const mutation = isSupplier ? createSupplier : createCustomer;
    mutation.mutate(payload, {
      onSuccess: (created) => {
        onOpenChange(false);
        onSaved?.(created);
        window.requestAnimationFrame(() => {
          toast.success(isSupplier ? "Supplier added" : "Customer added");
        });
      },
    });
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleDialogClose}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-border bg-card p-0 text-card-foreground shadow-lg backdrop:bg-background/75 backdrop:backdrop-blur-xs"
    >
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground">
            {isEditing ? (
              isSupplier ? (
                <TruckIcon className="size-4.5" aria-hidden="true" />
              ) : (
                <UsersIcon className="size-4.5" aria-hidden="true" />
              )
            ) : (
              <NewPartyIcon partyKind={partyKind} className="size-4.5" />
            )}
          </div>
          <h1 id={titleId} className="font-sans text-lg font-bold tracking-tight">
            {isEditing ? `Edit ${entityLabel}` : `New ${entityLabel}`}
          </h1>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Close dialog"
          onClick={() => onOpenChange(false)}
        >
          <XIcon className="size-4" aria-hidden="true" />
        </Button>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4 p-5">
        <div className="flex items-start gap-3.5">
          <div className="relative shrink-0 pt-6">
            <label
              htmlFor={photoInputId}
              aria-label={
                photoFileId || photoPreviewUrl
                  ? isSupplier
                    ? "Change supplier photo"
                    : "Change customer photo"
                  : isSupplier
                    ? "Add supplier photo"
                    : "Add customer photo"
              }
              title={photoFileId || photoPreviewUrl ? "Change photo" : "Add photo"}
              className="group relative block size-14 cursor-pointer rounded-full focus-within:ring-2 focus-within:ring-ring"
            >
              {photoPreviewUrl ? (
                <img
                  src={photoPreviewUrl}
                  alt={watchedName || entityLabel}
                  className="size-14 aspect-square rounded-full border border-border object-cover"
                />
              ) : photoFileId ? (
                <CustomerAvatar
                  name={watchedName || entityLabel}
                  photoFileId={photoFileId}
                  className="size-14 text-base"
                />
              ) : (
                <div className="flex size-14 items-center justify-center rounded-full border border-dashed border-input bg-muted/60 font-sans text-base font-semibold text-foreground transition-colors group-hover:border-foreground/40">
                  {watchedName.trim() ? (
                    getInitials(watchedName)
                  ) : (
                    <CameraIcon
                      className="size-5 text-muted-foreground transition-colors group-hover:text-foreground"
                      aria-hidden="true"
                    />
                  )}
                </div>
              )}

              {isUploadingPhoto && (
                <span className="absolute inset-0 flex items-center justify-center rounded-full bg-background/75">
                  <Loader2Icon className="size-5 animate-spin text-foreground" aria-hidden="true" />
                </span>
              )}

              <span className="absolute -right-0.5 -bottom-0.5 flex size-5.5 items-center justify-center rounded-full border border-border bg-secondary text-secondary-foreground shadow-xs">
                <CameraIcon className="size-3" aria-hidden="true" />
              </span>
            </label>

            {(photoFileId || photoPreviewUrl) && !isUploadingPhoto && (
              <button
                type="button"
                aria-label="Remove photo"
                title="Remove photo"
                onClick={handleRemovePhoto}
                className="absolute top-5 -right-1 flex size-5 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-xs transition-colors hover:text-destructive"
              >
                <XIcon className="size-3" aria-hidden="true" />
              </button>
            )}

            <input
              ref={photoInputRef}
              id={photoInputId}
              type="file"
              accept="image/*"
              disabled={isUploadingPhoto}
              onChange={handlePhotoChange}
              className="sr-only"
            />
          </div>

          <div className="min-w-0 flex-1 space-y-1.5">
            <label htmlFor={nameId} className="block text-sm font-medium text-foreground">
              {isSupplier ? "Supplier name" : "Customer name"} <span aria-hidden="true">*</span>
            </label>
            <input
              id={nameId}
              type="text"
              autoFocus
              autoComplete="name"
              enterKeyHint="next"
              aria-invalid={errors.name ? "true" : "false"}
              aria-describedby={errors.name ? nameErrorId : undefined}
              {...register("name")}
              placeholder={isSupplier ? "Sri Rice Mill" : "Ramesh Kumar"}
              className="min-h-12 w-full rounded-xl border border-input bg-background px-3.5 text-base text-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 aria-[invalid=true]:border-destructive"
            />
            {errors.name && (
              <p id={nameErrorId} className="text-xs text-destructive">
                {errors.name.message}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor={phoneId} className="block text-sm font-medium text-foreground">
            Phone number
          </label>
          <input
            id={phoneId}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            enterKeyHint="next"
            aria-invalid={errors.phone ? "true" : "false"}
            aria-describedby={errors.phone ? phoneErrorId : undefined}
            {...register("phone")}
            placeholder="9876543210"
            className="min-h-12 w-full rounded-xl border border-input bg-background px-3.5 text-base text-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 aria-[invalid=true]:border-destructive"
          />
          {errors.phone && (
            <p id={phoneErrorId} className="text-xs text-destructive">
              {errors.phone.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor={aliasesId} className="block text-sm font-medium text-foreground">
            Nicknames or landmarks
          </label>
          <p id={aliasesHelpId} className="text-xs text-muted-foreground">
            Separate multiple names with commas, such as Temple Ramesh, Ramesh anna
          </p>
          <input
            id={aliasesId}
            type="text"
            enterKeyHint="next"
            aria-describedby={aliasesHelpId}
            {...register("aliasesText")}
            placeholder={
              isSupplier ? "Rice supplier, Main road mill" : "Temple Ramesh, Ramesh anna"
            }
            className="min-h-12 w-full rounded-xl border border-input bg-background px-3.5 text-base text-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
          />
        </div>

        {(photoStatus?.type === "error" ||
          recorderError ||
          voiceFeedback ||
          activeSubmitMutation.isError) && (
          <p
            role={
              activeSubmitMutation.isError ||
              photoStatus?.type === "error" ||
              Boolean(recorderError) ||
              voiceFeedback?.type === "error"
                ? "alert"
                : "status"
            }
            className={
              activeSubmitMutation.isError ||
              photoStatus?.type === "error" ||
              Boolean(recorderError) ||
              voiceFeedback?.type === "error"
                ? "rounded-xl bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
                : "rounded-xl bg-primary/10 px-3 py-2 text-xs font-medium text-primary"
            }
          >
            {activeSubmitMutation.isError
              ? getSafeErrorMessage(activeSubmitMutation.error)
              : photoStatus?.type === "error"
                ? photoStatus.text
                : (recorderError ?? voiceFeedback?.text)}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          {isRecording ? (
            <div className="flex w-full items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Cancel voice recording"
                onClick={handleCancelVoiceFill}
                className="size-11 shrink-0 rounded-full border-border bg-background text-muted-foreground hover:text-foreground"
              >
                <XIcon className="size-4" aria-hidden="true" />
              </Button>
              <div className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-full border border-border bg-background pr-1.5 pl-3 sm:gap-2.5 sm:pl-3.5">
                <span
                  className="size-2 shrink-0 animate-pulse rounded-full bg-destructive"
                  aria-hidden="true"
                />
                <span className="font-mono text-xs font-semibold tabular-nums text-destructive">
                  {formatTimer(durationSeconds)}
                </span>
                <div className="flex flex-1 items-center justify-center gap-1" aria-hidden="true">
                  {LIVE_BARS.map((weight, idx) => {
                    const barHeight = Math.max(
                      4,
                      Math.round((0.25 + audioLevel * 0.75) * weight * 16),
                    );
                    return (
                      <span
                        key={idx}
                        style={{ height: `${barHeight}px` }}
                        className="w-1 rounded-full bg-destructive transition-[height] duration-75"
                      />
                    );
                  })}
                </div>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={handleStopVoiceFill}
                  className="h-9 shrink-0 gap-1.5 rounded-full px-3.5 font-semibold"
                >
                  <SquareIcon className="size-3 fill-current" aria-hidden="true" />
                  <span>Stop</span>
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2">
                {voiceFillMutation.isPending ? (
                  <div className="flex h-11 items-center gap-2 rounded-full border border-border bg-background px-3 text-xs font-semibold text-foreground sm:px-3.5">
                    <Loader2Icon className="size-4 animate-spin text-primary" aria-hidden="true" />
                    <span className="hidden sm:inline">Analyzing</span>
                  </div>
                ) : (
                  <Button
                    type="button"
                    size="icon"
                    variant="default"
                    disabled={isSubmitting || isUploadingPhoto}
                    aria-label={isSupplier ? "Speak supplier details" : "Speak customer details"}
                    title={isSupplier ? "Speak supplier details" : "Speak customer details"}
                    onClick={handleStartVoiceFill}
                    className="size-11 shrink-0 rounded-full shadow-xs"
                  >
                    <MicIcon className="size-5" aria-hidden="true" />
                  </Button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={voiceFillMutation.isPending}
                  className="min-h-11 rounded-xl"
                  onClick={() => onOpenChange(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting || isUploadingPhoto || voiceFillMutation.isPending}
                  className="min-h-11 gap-1.5 rounded-xl font-semibold"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
                      <span>Saving</span>
                    </>
                  ) : isEditing ? (
                    <>
                      <CheckIcon className="size-4" aria-hidden="true" />
                      <span>Save changes</span>
                    </>
                  ) : isSupplier ? (
                    "Add supplier"
                  ) : (
                    "Add customer"
                  )}
                </Button>
              </div>
            </>
          )}
        </div>
      </form>
    </dialog>
  );
}
