"use client";

import { useMemo, useState } from "react";
import { useProfile, useActivities, useFriends, useGenerateImage, useSourcePhotos } from "@/hooks";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FriendSelector } from "./FriendSelector";
import { GeneratedImagePreview } from "./GeneratedImagePreview";
import { CameraCapture } from "./CameraCapture";

const LOCATION_IDEAS = [
  "koyo viewing, kyoto",
  "día de los muertos, oaxaca",
  "diwali celebrations, delhi",
  "oktoberfest, munich",
];

type Step = "capture-photo" | "select-friends" | "generating" | "done";

export function GenerateWizard() {
  const { profile, loading: profileLoading } = useProfile();
  const { activities, loading: activitiesLoading } = useActivities();
  const { friends, loading: friendsLoading } = useFriends("accepted");
  const { generateImage, loading: generating, error: generateError } = useGenerateImage();

  const [step, setStep] = useState<Step>("capture-photo");
  const [selectedFriendIds, setSelectedFriendIds] = useState<string[]>([]);
  const [generationMethod, setGenerationMethod] = useState<'single-stage' | 'two-stage'>('two-stage'); // Default to photorealistic
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  const [generatedImageId, setGeneratedImageId] = useState<string | null>(null);
  const [generatedLocation, setGeneratedLocation] = useState<string | null>(null);
  const { uploadPhoto } = useSourcePhotos();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [locationSeed, setLocationSeed] = useState(0);

  const shuffledLocations = useMemo(() => {
    return [...LOCATION_IDEAS].sort(() => Math.random() - 0.5);
  }, [locationSeed]);

  // Capture step: upload captured photo and move to next step
  const handleCaptureAndUpload = async (file: File) => {
    try {
      setUploading(true);
      setUploadError(null);
      // Mark as primary so generation will use it
      await uploadPhoto(file, true);
      setStep("select-friends");
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "upload didn't work");
    } finally {
      setUploading(false);
    }
  };

  // Select friends and generate (with random activity)
  const handleGenerate = async () => {
    if (!profile || activities.length === 0) return;

    // Randomly select an activity
    const randomActivity = activities[Math.floor(Math.random() * activities.length)];

    const participantIds = [profile.id, ...selectedFriendIds];

    setStep("generating");

    try {
      const result = await generateImage({
        activityId: randomActivity.id,
        participantIds,
        generationType: "manual",
        generationMethod,
      });

      setGeneratedImageUrl(result.imageUrl);
      setGeneratedImageId(result.imageId);
      setGeneratedLocation(result.sceneLocation || result.activity?.name || null);
      setStep("done");
    } catch (error) {
      console.error("Generation failed:", error);
      // Stay on generating step to show error
    }
  };

  const handleStartOver = () => {
    setStep("capture-photo");
    setSelectedFriendIds([]);
    setGenerationMethod('two-stage'); // Reset to default
    setGeneratedImageUrl(null);
    setGeneratedImageId(null);
    setGeneratedLocation(null);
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
            <div className="text-6xl mb-4"></div>
            <h2 className="text-3xl font-bold text-white mb-2">take your first selfie</h2>
            <p className="text-white/80 max-w-xl mx-auto">
              casual and natural works best. we&apos;ll use it to drop you into better moments.
            </p>
          </div>
          <CameraCapture onCapture={handleCaptureAndUpload} className="w-full max-w-xs sm:max-w-sm md:max-w-md mx-auto" />
          {uploadError && (
            <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-200">
              <p className="font-semibold mb-1">upload didn&apos;t work</p>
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

  // Step 2: Select friends
  if (step === "select-friends") {
    return (
      <div className="relative rounded-2xl border border-white/20 bg-linear-to-br from-white/10 via-white/5 to-transparent backdrop-blur-xl p-8">
        <h2 className="text-3xl font-bold text-white mb-2">
          generate photos with friends
        </h2>
        <p className="text-white/70 mb-6">
          experience fall together. you&apos;re auto-included, so invite the rest of the crew.
        </p>

          <FriendSelector
            friends={friends}
            selectedIds={selectedFriendIds}
            onChange={setSelectedFriendIds}
          />

          <div className="mt-6 p-4 rounded-lg bg-white/5 border border-white/10">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-white font-semibold">where to next?</h3>
              <button
                type="button"
                onClick={() => setLocationSeed((seed) => seed + 1)}
                className="text-sm text-white/70 hover:text-white transition-colors"
              >
                randomize
              </button>
            </div>
            <ul className="space-y-1 text-white/80 text-sm">
              {shuffledLocations.map((location) => (
                <li key={location}>• {location}</li>
              ))}
            </ul>
          </div>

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
                <div className="text-2xl mb-2"></div>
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
                <div className="text-2xl mb-2"></div>
                <div className="text-white font-semibold text-sm">Fast</div>
                <div className="text-white/60 text-xs mt-1">Single-stage (Legacy)</div>
              </button>
            </div>
          </div>

        <div className="mt-6">
          <Button
            onClick={handleGenerate}
            disabled={selectedFriendIds.length === 0}
            className="w-full bg-linear-to-r from-orange-500 to-yellow-500 hover:from-orange-600 hover:to-yellow-600 text-white"
          >
            create my moment
          </Button>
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
            {generationMethod === 'two-stage' ? '🍂' : '⚡️'}
          </div>
          <h2 className="text-2xl font-bold text-white mb-4">
            creating your moment...
          </h2>
          <p className="text-white/80 mb-8">
            (this takes ~30 seconds)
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
              <p className="font-semibold mb-2">something went wrong</p>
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
        locationLabel={generatedLocation || undefined}
        onStartOver={handleStartOver}
      />
    );
  }

  return null;
}
