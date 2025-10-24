"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { createClient as createSupabaseClient } from "@/lib/supabase/client";
import type { Tables } from "@/types/database.types";
import { SignedIn, SignedOut, SignInButton } from "@clerk/nextjs";

type Stage = "choose" | "upload" | "processing" | "done";

type ActivityRow = Tables<"activities">;

const ACCEPTED_IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
];

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB

export default function ActivityImageWizard() {
  const [stage, setStage] = useState<Stage>("choose");

  // Activities
  const [activities, setActivities] = useState<ActivityRow[]>([]);
  const [isLoadingActivities, setIsLoadingActivities] = useState(false);
  const [activitiesError, setActivitiesError] = useState<string | null>(null);
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);

  // Upload state
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);

  // Fancy micro copy
  const stepTitles = useMemo(
    () => ["Choose activity", "Upload photo", "Processing", "Ready"],
    []
  );

  const currentStepIndex = useMemo(() => {
    switch (stage) {
      case "choose":
        return 0;
      case "upload":
        return 1;
      case "processing":
        return 2;
      case "done":
        return 3;
    }
  }, [stage]);

  useEffect(() => {
    // Fetch activities once
    let mounted = true;
    (async () => {
      try {
        setIsLoadingActivities(true);
        setActivitiesError(null);
        const res = await fetch("/api/activities", { cache: "no-store" });
        const json = await res.json();
        if (!res.ok) throw new Error(json?.message || "Failed to load activities");
        if (!mounted) return;
        const list: ActivityRow[] = json?.activities ?? [];
        setActivities(list);
      } catch (err) {
        if (!mounted) return;
        setActivitiesError(err instanceof Error ? err.message : "Failed to load activities");
      } finally {
        if (mounted) setIsLoadingActivities(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Cleanup preview URL
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const onChooseActivity = useCallback((id: string) => {
    setSelectedActivityId(id);
    setStage("upload");
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const validateAndSetFile = useCallback((file: File | null) => {
    if (!file) return;
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      setUploadError("Unsupported format. Use PNG, JPG, or WEBP.");
      setSelectedFile(null);
      setPreviewUrl(null);
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setUploadError("File too large. Max 10MB.");
      setSelectedFile(null);
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setUploadError(null);
    setSelectedFile(file);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return url;
    });
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      const f = e.dataTransfer?.files?.[0] ?? null;
      validateAndSetFile(f);
    },
    [validateAndSetFile]
  );

  const onFileInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0] ?? null;
      validateAndSetFile(f);
    },
    [validateAndSetFile]
  );

  const startUpload = useCallback(async () => {
    if (!selectedFile) return;
    setIsUploading(true);
    setUploadProgress(0);
    setUploadError(null);

    // Simulate progress while uploading
    let progress = 0;
    const progressTimer = setInterval(() => {
      progress = Math.min(progress + Math.random() * 12, 90);
      setUploadProgress(Math.floor(progress));
    }, 250);

    try {
      const supabase = createSupabaseClient();
      const extension = selectedFile.name.split(".").pop()?.toLowerCase() || "png";
      const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;

      const { data, error } = await supabase.storage
        .from("source-photos")
        .upload(path, selectedFile, {
          cacheControl: "3600",
          upsert: false,
          contentType: selectedFile.type,
        });

      if (error) throw new Error(error.message);

      const { data: publicData } = supabase.storage
        .from("source-photos")
        .getPublicUrl(data.path);

      setUploadProgress(100);
      setUploadedUrl(publicData.publicUrl);
      setStage("processing");

      // Brief processing animation
      setTimeout(() => {
        setStage("done");
      }, 1200);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Upload failed. Please try again."
      );
    } finally {
      clearInterval(progressTimer);
      setIsUploading(false);
    }
  }, [selectedFile]);

  const resetAll = useCallback(() => {
    setStage("choose");
    setSelectedActivityId(null);
    setSelectedFile(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setIsUploading(false);
    setUploadProgress(0);
    setUploadError(null);
    setUploadedUrl(null);
  }, [previewUrl]);

  const selectedActivity = useMemo(
    () => activities.find((a) => a.id === selectedActivityId) || null,
    [activities, selectedActivityId]
  );

  return (
    <div
      className="relative w-full rounded-3xl border border-white/20 bg-gradient-to-br from-white/10 via-white/5 to-transparent backdrop-blur-xl p-4 sm:p-6 shadow-[0_20px_40px_rgba(0,0,0,0.15)]"
      style={{
        background:
          "linear-gradient(135deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.06) 50%, transparent 100%), linear-gradient(45deg, rgba(255,107,53,0.12) 0%, rgba(255,193,7,0.08) 50%, rgba(255,87,34,0.1) 100%)",
      }}
    >
      {/* Animated border */}
      <div
        className="pointer-events-none absolute inset-0 rounded-3xl opacity-60"
        style={{
          background: "linear-gradient(45deg, #ff6b35, #ffc107, #ff5722, #ff6b35)",
          backgroundSize: "400% 400%",
          animation: "gradientShift 6s ease infinite",
          padding: 2,
          mask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
          WebkitMask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
          WebkitMaskComposite: "xor",
          maskComposite: "exclude",
        }}
      />

      {/* Header */}
      <div className="relative z-10 mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base sm:text-lg font-semibold tracking-tight">Start your fall moment</h3>
          <p className="text-sm text-white/70">Pick an activity, add your photo, and you’re set.</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-white/70">Step {currentStepIndex + 1} of 4</span>
        </div>
      </div>

      {/* Stepper */}
      <div className="relative z-10 mb-5 grid grid-cols-4 gap-2">
        {stepTitles.map((title, idx) => {
          const active = idx === currentStepIndex;
          const complete = idx < currentStepIndex;
          return (
            <div
              key={title}
              className={`flex items-center justify-center rounded-xl px-2 py-1.5 text-[11px] sm:text-xs transition-all ${
                active
                  ? "bg-white/15 text-white shadow-sm"
                  : complete
                  ? "bg-white/10 text-white/80"
                  : "bg-white/5 text-white/60"
              }`}
            >
              {title}
            </div>
          );
        })}
      </div>

      <SignedOut>
        <div className="relative z-10">
          <div className="rounded-2xl border border-white/15 bg-white/5 p-4">
            <p className="text-sm text-white/80">Sign in to continue.</p>
            <div className="mt-3">
              <SignInButton>
                <Button size="sm">Sign in</Button>
              </SignInButton>
            </div>
          </div>
        </div>
      </SignedOut>

      <SignedIn>
        {/* Choose Activity */}
        {stage === "choose" && (
          <div className="relative z-10 space-y-4">
            {isLoadingActivities && (
              <div className="rounded-2xl border border-white/15 bg-white/5 p-4">
                <div className="h-24 animate-pulse rounded-xl bg-white/10" />
                <div className="mt-2 h-4 w-1/3 animate-pulse rounded bg-white/10" />
              </div>
            )}
            {activitiesError && (
              <div className="rounded-2xl border border-white/15 bg-white/5 p-4">
                <p className="text-sm text-red-300">{activitiesError}</p>
                <div className="mt-2">
                  <Button size="sm" variant="outline" onClick={() => window.location.reload()}>Retry</Button>
                </div>
              </div>
            )}
            {!isLoadingActivities && !activitiesError && (
              <div className="space-y-3">
                <div className="text-sm text-white/80">Select your activity</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-60 overflow-auto pr-1">
                  {activities.map((a) => (
                    <button
                      key={a.id}
                      onClick={() => onChooseActivity(a.id)}
                      className="group relative flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 p-3 text-left transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                    >
                      <span className="text-lg">{a.emoji}</span>
                      <span className="text-sm text-white/90 truncate">{a.name}</span>
                      <span className="pointer-events-none absolute inset-0 -z-10 rounded-xl opacity-0 transition group-hover:opacity-100"
                        style={{
                          background:
                            "linear-gradient(135deg, rgba(255,107,53,0.2) 0%, rgba(255,193,7,0.15) 50%, rgba(255,87,34,0.2) 100%)",
                          filter: "blur(10px)",
                        }}
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Upload Photo */}
        {stage === "upload" && (
          <div className="relative z-10 space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-sm text-white/80">
                Activity: <span className="font-medium text-white">{selectedActivity?.emoji} {selectedActivity?.name}</span>
              </div>
              <Button size="sm" variant="ghost" onClick={() => setStage("choose")}>
                Change
              </Button>
            </div>

            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`relative rounded-2xl border border-white/15 bg-white/5 p-5 transition ${
                isDragOver ? "ring-2 ring-white/40 bg-white/10" : ""
              }`}
            >
              <div className="flex flex-col items-center gap-3 text-center">
                {previewUrl ? (
                  <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-white/15">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={previewUrl} alt="Preview" className="h-full w-full object-cover" />
                  </div>
                ) : (
                  <>
                    <div className="text-sm text-white/80">Drag and drop an image here</div>
                    <div className="text-xs text-white/60">PNG, JPG, WEBP up to 10MB</div>
                  </>
                )}
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Button size="sm" onClick={() => inputRef.current?.click()}>Browse</Button>
                  <input
                    ref={inputRef}
                    type="file"
                    accept={ACCEPTED_IMAGE_TYPES.join(",")}
                    onChange={onFileInputChange}
                    className="hidden"
                  />
                  {previewUrl && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSelectedFile(null);
                        if (previewUrl) URL.revokeObjectURL(previewUrl);
                        setPreviewUrl(null);
                        setUploadError(null);
                      }}
                    >
                      Remove
                    </Button>
                  )}
                </div>
              </div>
            </div>

            {uploadError && (
              <div className="rounded-xl border border-red-300/30 bg-red-400/10 p-3 text-sm text-red-200">
                {uploadError}
              </div>
            )}

            <div className="flex items-center gap-2">
              <Button
                className="flex-1"
                onClick={startUpload}
                disabled={!selectedFile || isUploading}
              >
                {isUploading ? `Uploading ${uploadProgress}%` : "Upload photo"}
              </Button>
              <Button variant="ghost" onClick={resetAll} disabled={isUploading}>
                Cancel
              </Button>
            </div>

            {isUploading && (
              <div className="rounded-xl border border-white/15 bg-white/5 p-3">
                <div className="mb-2 flex items-center justify-between text-xs text-white/80">
                  <span>Uploading…</span>
                  <span className="font-mono">{uploadProgress}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded bg-white/10">
                  <div
                    className="h-full rounded bg-gradient-to-r from-orange-500 via-yellow-400 to-red-500"
                    style={{ width: `${uploadProgress}%`, transition: "width 200ms ease" }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Processing */}
        {stage === "processing" && (
          <div className="relative z-10 space-y-4">
            <div className="rounded-2xl border border-white/15 bg-white/5 p-5">
              <div className="mb-3 text-sm text-white/80">We’re preparing your moment…</div>
              <div className="grid grid-cols-6 gap-2">
                {Array.from({ length: 12 }).map((_, i) => (
                  <div
                    key={i}
                    className="aspect-square w-full rounded-lg bg-white/10 animate-pulse"
                    style={{ animationDelay: `${(i % 6) * 100}ms` }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Done */}
        {stage === "done" && (
          <div className="relative z-10 space-y-4">
            <div className="rounded-2xl border border-white/15 bg-white/5 p-5">
              <div className="mb-2 text-sm text-white/90">All set!</div>
              {uploadedUrl ? (
                <div className="space-y-3">
                  <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-white/15">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={uploadedUrl} alt="Uploaded" className="h-full w-full object-cover" />
                  </div>
                  <div className="text-xs text-white/70 break-all">{uploadedUrl}</div>
                </div>
              ) : (
                <p className="text-sm text-white/70">Your photo has been uploaded.</p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button className="flex-1" onClick={resetAll}>Create another</Button>
              <Button variant="outline" onClick={() => setStage("upload")}>Replace photo</Button>
            </div>
          </div>
        )}
      </SignedIn>
    </div>
  );
}


