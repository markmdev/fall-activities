"use client";

import { useParams } from "next/navigation";
import AuthHeader from "@/components/AuthHeader";
import { useImageDetails } from "@/hooks";
import Image from "next/image";
import Link from "next/link";

export default function ImageDetailPage() {
  const params = useParams();
  const imageId = params.id as string;
  const { image, loading, error } = useImageDetails(imageId);

  if (loading) {
    return (
      <div className="min-h-screen relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-orange-500/20 via-yellow-500/10 to-red-500/20" />
        <AuthHeader />
        <main className="relative z-10 p-8 sm:p-16 md:p-24 lg:p-32 pt-20">
          <div className="max-w-6xl mx-auto">
            <div className="animate-pulse space-y-6">
              <div className="aspect-square bg-white/10 rounded-2xl" />
              <div className="h-48 bg-white/10 rounded-2xl" />
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (error || !image) {
    return (
      <div className="min-h-screen relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-orange-500/20 via-yellow-500/10 to-red-500/20" />
        <AuthHeader />
        <main className="relative z-10 p-8 sm:p-16 md:p-24 lg:p-32 pt-20">
          <div className="max-w-6xl mx-auto">
            <div className="rounded-2xl bg-red-500/10 border border-red-500/20 p-6 text-white text-center">
              <p className="text-lg font-semibold">Image not found</p>
              <p className="text-sm text-white/80 mt-2">{error || "This image does not exist"}</p>
              <Link
                href="/generated-images"
                className="inline-block mt-4 px-6 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-sm transition-colors"
              >
                Back to Gallery
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const creatorDisplayName =
    image.creator.display_name ?? image.creator.username ?? "Fall friend";
  const creatorUsername = image.creator.username
    ? `@${image.creator.username}`
    : null;

  const formatDateTime = (dateString: string) =>
    new Date(dateString).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 z-0">
        <div
          className="absolute inset-0 opacity-60"
          style={{
            background: `
              radial-gradient(circle at 20% 80%, rgba(255, 107, 53, 0.3) 0%, transparent 50%),
              radial-gradient(circle at 80% 20%, rgba(255, 193, 7, 0.25) 0%, transparent 50%),
              linear-gradient(135deg, rgba(255, 152, 0, 0.1) 0%, rgba(255, 107, 53, 0.15) 100%)
            `,
          }}
        />
      </div>

      <AuthHeader />

      <main className="relative z-10 p-8 sm:p-16 md:p-24 lg:p-32 space-y-8 pt-28">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Left: Image */}
            <div className="space-y-4">
              <div className="relative aspect-square w-full rounded-2xl overflow-hidden border-2 border-white/20 shadow-2xl">
                <Image
                  src={image.image_url}
                  alt={image.prompt || image.activity.name}
                  fill
                  className="object-cover"
                  priority
                />
              </div>

              {/* Activity badge */}
              {/* <div className="flex items-center justify-center gap-2 p-4 rounded-xl bg-white/10 backdrop-blur-sm border border-white/20">
                <span className="text-3xl">{image.activity.emoji}</span>
                <span className="text-xl font-semibold text-white">{image.activity.name}</span>
              </div> */}
            </div>

            {/* Right: Details */}
            <div className="space-y-6">
              {/* Creator */}
              <div className="relative rounded-2xl border border-white/20 bg-gradient-to-br from-white/10 via-white/5 to-transparent backdrop-blur-xl p-6">
                <Link href={`/profile/${image.creator.id}`} className="block group">
                  <div className="flex items-center gap-3">
                    <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-white/20 bg-white/5">
                      {image.creator.avatar_url ? (
                        <Image
                          src={image.creator.avatar_url}
                          alt={creatorDisplayName}
                          width={64}
                          height={64}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-3xl bg-gradient-to-br from-orange-500/20 to-yellow-500/20">
                          👤
                        </div>
                      )}
                    </div>
                    <div>
                      <p className="text-white font-semibold group-hover:text-orange-300 transition-colors">
                        {creatorDisplayName}
                      </p>
                      {creatorUsername && (
                        <p className="text-white/70 text-sm">{creatorUsername}</p>
                      )}
                    </div>
                  </div>
                </Link>
              </div>

              {/* Participants */}
              {image.participants.length > 0 && (
                <div className="relative rounded-2xl border border-white/20 bg-gradient-to-br from-white/10 via-white/5 to-transparent backdrop-blur-xl p-6">
                  <h3 className="text-white font-semibold mb-4">Tagged Friends</h3>
                  <div className="flex flex-wrap gap-3">
                    {image.participants.map((participant) => (
                      <Link
                        key={participant.id}
                        href={`/profile/${participant.id}`}
                        className="group flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/20 transition-all"
                      >
                        <div className="w-8 h-8 rounded-full overflow-hidden border border-white/20 bg-white/5">
                          {participant.avatar_url ? (
                            <Image
                              src={participant.avatar_url}
                              alt={participant.display_name ?? participant.username ?? "Friend"}
                              width={32}
                              height={32}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs bg-gradient-to-br from-orange-500/20 to-yellow-500/20">
                              👤
                            </div>
                          )}
                        </div>
                        <span className="text-sm text-white group-hover:text-orange-300 transition-colors">
                          {participant.display_name ?? participant.username ?? "Friend"}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              <div className="relative rounded-2xl border border-white/20 bg-gradient-to-br from-white/10 via-white/5 to-transparent backdrop-blur-xl p-6 space-y-4">
                <h3 className="text-white font-semibold">Image Details</h3>
                <div className="space-y-3 text-sm text-white/80">
                  <div>
                    <p className="font-medium text-white">Prompt</p>
                    <p className="mt-1 text-white/70">
                      {image.prompt || "No prompt provided"}
                    </p>
                  </div>
                  <div>
                    <p className="font-medium text-white">Activity</p>
                    <p className="mt-1 text-white/70">
                      {image.activity.emoji} {image.activity.name}
                    </p>
                  </div>
                  <div>
                    <p className="font-medium text-white">Created</p>
                    <p className="mt-1 text-white/70">
                      {formatDateTime(image.created_at)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
