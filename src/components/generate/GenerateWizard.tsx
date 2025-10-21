"use client";

import { useState } from "react";
import { useProfile, useActivities, useFriends, useGenerateImage, useSourcePhotos } from "@/hooks";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ActivitySelector } from "./ActivitySelector";
import { FriendSelector } from "./FriendSelector";
import { GeneratedImagePreview } from "./GeneratedImagePreview";
import { CameraCapture } from "./CameraCapture";

type Step = "capture-photo" | "select-activity" | "select-friends" | "generating" | "done";

export function GenerateWizard() {
  const { profile, loading: profileLoading } = useProfile();
  const { activities, loading: activitiesLoading } = useActivities();
  const { friends, loading: friendsLoading } = useFriends("accepted");
  const { generateImage, loading: generating, error: generateError } = useGenerateImage();

  const [step, setStep] = useState<Step>("capture-photo");
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);
  const [selectedFriendIds, setSelectedFriendIds] = useState<string[]>([]);
  const [generationMethod, setGenerationMethod] = useState<'single-stage' | 'two-stage'>('two-stage'); // Default to photorealistic
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  const [generatedImageId, setGeneratedImageId] = useState<string | null>(null);
  const { uploadPhoto } = useSourcePhotos();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Capture step: upload captured photo and move to next step
  const handleCaptureAndUpload = async (file: File) => {
    try {
      setUploading(true);
      setUploadError(null);
      // Mark as primary so generation will use it
      await uploadPhoto(file, true);
      setStep("select-activity");
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Failed to upload photo");
    } finally {
      setUploading(false);
    }
  };

  // Select activity
  const handleActivitySelect = (activityId: string) => {
    setSelectedActivityId(activityId);
    setStep("select-friends");
  };

  // Select friends and generate
  const handleGenerate = async () => {
    if (!selectedActivityId || !profile) return;

    const participantIds = [profile.id, ...selectedFriendIds];

    setStep("generating");

    try {
      const result = await generateImage({
        activityId: selectedActivityId,
        participantIds,
        generationType: "manual",
        generationMethod,
      });

      setGeneratedImageUrl(result.imageUrl);
      setGeneratedImageId(result.imageId);
      setStep("done");
    } catch (error) {
      console.error("Generation failed:", error);
      // Stay on generating step to show error
    }
  };

  const handleStartOver = () => {
    setStep("select-activity");
    setSelectedActivityId(null);
    setSelectedFriendIds([]);
    setGenerationMethod('two-stage'); // Reset to default
    setGeneratedImageUrl(null);
    setGeneratedImageId(null);
  };

  // Loading states (don't block camera step on other loads)
  if (step !== "capture-photo" && (profileLoading || activitiesLoading || friendsLoading)) {
    return (
      <div className="relative rounded-2xl border border-white/20 bg-linear-to-br from-white/10 via-white/5 to-transparent backdrop-blur-xl p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-white/10 rounded w-1/3" />
          <div className="h-64 bg-white/10 rounded" />
        </div>
      </div>
    );
  }

  // Step 1: Capture photo with webcam (replaces avatar requirement)
  if (step === "capture-photo") {
    return (
      <div className="relative rounded-2xl border border-white/20 bg-linear-to-br from-white/10 via-white/5 to-transparent backdrop-blur-xl p-8">
        <div className="space-y-6">
          <div className="text-center">
            <div className="text-6xl mb-4">📷</div>
            <h2 className="text-2xl font-bold text-white mb-2">Take a quick selfie</h2>
            <p className="text-white/80 max-w-xl mx-auto">
              We use this photo as the source for AI generation. Your profile avatar is not used.
            </p>
          </div>
          <CameraCapture onCapture={handleCaptureAndUpload} className="w-full max-w-xs sm:max-w-sm md:max-w-md mx-auto" />
          {uploadError && (
            <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-200">
              <p className="font-semibold mb-1">Upload Failed</p>
              <p className="text-sm">{uploadError}</p>
            </div>
          )}
          {uploading && (
            <div className="text-center text-white/80">Uploading photo...</div>
          )}
          {!profileLoading && (
            <div className="text-center">
              <Link href="/profile" className="text-white/60 underline hover:text-white/90 text-sm">
                Manage your source photos in profile
              </Link>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Step 2: Select activity
  if (step === "select-activity") {
    return (
      <div className="relative rounded-2xl border border-white/20 bg-linear-to-br from-white/10 via-white/5 to-transparent backdrop-blur-xl p-8">
        <h2 className="text-2xl font-bold text-white mb-6">
          Step 1: Choose Activity 🍂
        </h2>
        <ActivitySelector
          activities={activities}
          selectedId={selectedActivityId}
          onSelect={handleActivitySelect}
        />
      </div>
    );
  }

  // Step 3: Select friends
  if (step === "select-friends") {
    const selectedActivity = activities.find((a) => a.id === selectedActivityId);

    return (
      <div className="space-y-6">
        {/* Selected activity badge */}
        <div className="relative rounded-2xl border border-white/20 bg-linear-to-br from-white/10 via-white/5 to-transparent backdrop-blur-xl p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-3xl">{selectedActivity?.emoji}</span>
              <div>
                <p className="text-white/70 text-sm">Selected Activity</p>
                <p className="text-white font-semibold">{selectedActivity?.name}</p>
              </div>
            </div>
            <Button
              onClick={() => setStep("select-activity")}
              variant="outline"
              size="sm"
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              Change
            </Button>
          </div>
        </div>

        {/* Friend selector */}
        <div className="relative rounded-2xl border border-white/20 bg-linear-to-br from-white/10 via-white/5 to-transparent backdrop-blur-xl p-8">
          <h2 className="text-2xl font-bold text-white mb-2">
            Step 2: Select Friends 👥
          </h2>
          <p className="text-white/70 mb-6">
            Choose friends to include in the image (you'll be included automatically)
          </p>

          <FriendSelector
            friends={friends}
            selectedIds={selectedFriendIds}
            onChange={setSelectedFriendIds}
          />

          {/* Generation Method Selector */}
          <div className="mt-8 p-4 rounded-lg bg-white/5 border border-white/10">
            <h3 className="text-white font-semibold mb-3">Generation Method</h3>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setGenerationMethod('two-stage')}
                className={`p-4 rounded-lg border transition-all ${
                  generationMethod === 'two-stage'
                    ? 'bg-gradient-to-r from-orange-500/20 to-yellow-500/20 border-orange-500/50 ring-2 ring-orange-500/50'
                    : 'bg-white/5 border-white/10 hover:bg-white/10'
                }`}
              >
                <div className="text-2xl mb-2">✨</div>
                <div className="text-white font-semibold text-sm">Photorealistic</div>
                <div className="text-white/60 text-xs mt-1">Two-stage AI (Recommended)</div>
              </button>
              <button
                onClick={() => setGenerationMethod('single-stage')}
                className={`p-4 rounded-lg border transition-all ${
                  generationMethod === 'single-stage'
                    ? 'bg-gradient-to-r from-orange-500/20 to-yellow-500/20 border-orange-500/50 ring-2 ring-orange-500/50'
                    : 'bg-white/5 border-white/10 hover:bg-white/10'
                }`}
              >
                <div className="text-2xl mb-2">⚡</div>
                <div className="text-white font-semibold text-sm">Fast</div>
                <div className="text-white/60 text-xs mt-1">Single-stage (Legacy)</div>
              </button>
            </div>
          </div>

          <div className="mt-6 flex gap-3">
            <Button
              onClick={handleGenerate}
              disabled={selectedFriendIds.length === 0}
              className="flex-1 bg-linear-to-r from-orange-500 to-yellow-500 hover:from-orange-600 hover:to-yellow-600 text-white"
            >
              Generate Image ✨
            </Button>
            <Button
              onClick={() => setStep("select-activity")}
              variant="outline"
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              Back
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Step 4: Generating
  if (step === "generating") {
    return (
      <div className="relative rounded-2xl border border-white/20 bg-linear-to-br from-white/10 via-white/5 to-transparent backdrop-blur-xl p-8">
        <div className="text-center py-12">
          <div className="text-6xl mb-6 animate-bounce">
            {generationMethod === 'two-stage' ? '✨' : '⚡'}
          </div>
          <h2 className="text-2xl font-bold text-white mb-4">
            Generating Your Image...
          </h2>
          <p className="text-white/80 mb-8">
            {generationMethod === 'two-stage'
              ? 'Creating photorealistic scene with Imagen, then compositing with Nano Banana. This may take 60-90 seconds.'
              : 'Our AI is working its magic! This may take 30-60 seconds.'
            }
          </p>

          {/* Loading animation */}
          <div className="flex justify-center gap-2">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="w-3 h-3 bg-orange-500 rounded-full animate-pulse"
                style={{ animationDelay: `${i * 200}ms` }}
              />
            ))}
          </div>

          {generateError && (
            <div className="mt-6 p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-200">
              <p className="font-semibold mb-2">Generation Failed</p>
              <p className="text-sm">{generateError}</p>
              <Button
                onClick={handleStartOver}
                className="mt-4 bg-white/10 hover:bg-white/20"
                size="sm"
              >
                Try Again
              </Button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Step 5: Done
  if (step === "done" && generatedImageUrl && generatedImageId) {
    return (
      <GeneratedImagePreview
        imageUrl={generatedImageUrl}
        imageId={generatedImageId}
        onStartOver={handleStartOver}
      />
    );
  }

  return null;
}
