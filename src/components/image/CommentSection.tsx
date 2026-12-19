"use client";

import { useMemo, useState } from "react";
import { useComments, useProfile } from "@/hooks";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import Link from "next/link";

interface CommentSectionProps {
  imageId: string;
}

export function CommentSection({ imageId }: CommentSectionProps) {
  const { profile } = useProfile();
  const { comments, loading, hasMore, addComment, deleteComment, loadMore } = useComments(imageId);
  const [newComment, setNewComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const placeholderOptions = useMemo(
    () => ["need to do this", "adding to my list", "living for this"],
    []
  );
  const commentPlaceholder = useMemo(() => {
    const index = Math.floor(Math.random() * placeholderOptions.length);
    return placeholderOptions[index];
  }, [placeholderOptions]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setSubmitting(true);
    try {
      await addComment(newComment.trim());
      setNewComment("");
    } catch (error) {
      alert("Failed to post comment");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    if (!confirm("Delete this comment?")) return;

    try {
      await deleteComment(commentId);
    } catch (error) {
      alert("Failed to delete comment");
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (seconds < 60) return "just now";
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    if (seconds < 2592000) return `${Math.floor(seconds / 86400)}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="relative rounded-2xl border border-white/20 bg-gradient-to-br from-white/10 via-white/5 to-transparent backdrop-blur-xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-white font-semibold">
          friends can comment and react
        </h3>
        <span className="text-white/60 text-sm">{comments.length} notes</span>
      </div>

      {/* Comment form */}
      <form onSubmit={handleSubmit} className="mb-6">
        <textarea
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder={`"${commentPlaceholder}"`}
          className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/20 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-transparent resize-none"
          rows={3}
          maxLength={500}
        />
        <div className="flex justify-between items-center mt-2">
          <span className="text-xs text-white/60">{newComment.length}/500</span>
          <Button
            type="submit"
            disabled={!newComment.trim() || submitting}
            size="sm"
            className="bg-gradient-to-r from-orange-500 to-yellow-500 hover:from-orange-600 hover:to-yellow-600 text-white"
          >
            {submitting ? "Posting..." : "Post"}
          </Button>
        </div>
      </form>

      {/* Comments list */}
      {loading && comments.length === 0 ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="animate-pulse flex gap-3">
              <div className="w-10 h-10 bg-white/5 rounded-full" />
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-white/5 rounded w-1/4" />
                <div className="h-4 bg-white/5 rounded w-3/4" />
              </div>
            </div>
          ))}
        </div>
      ) : comments.length === 0 ? (
        <div className="text-center py-8 text-white/60">
          <p className="font-semibold mb-1">no comments yet</p>
          <p>your friends will love this</p>
        </div>
      ) : (
        <div className="space-y-4 max-h-96 overflow-y-auto">
          {comments.map((comment) => (
            <div key={comment.id} className="flex gap-3 p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors">
              <Link href={`/profile/${comment.profile.id}`}>
                <div className="w-10 h-10 rounded-full overflow-hidden border border-white/20 bg-white/5 flex-shrink-0">
                  {comment.profile.avatar_url ? (
                    <Image
                      src={comment.profile.avatar_url}
                      alt={comment.profile.display_name}
                      width={40}
                      height={40}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xl bg-gradient-to-br from-orange-500/20 to-yellow-500/20">
                      👤
                    </div>
                  )}
                </div>
              </Link>

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <Link href={`/profile/${comment.profile.id}`}>
                      <p className="text-white font-medium text-sm hover:text-orange-300 transition-colors truncate">
                        {comment.profile.display_name}
                      </p>
                    </Link>
                    <p className="text-white/60 text-xs">
                      {formatDate(comment.created_at)}
                    </p>
                  </div>

                  {profile?.id === comment.profile_id && (
                    <button
                      onClick={() => handleDelete(comment.id)}
                      className="text-white/60 hover:text-red-400 text-xs transition-colors"
                    >
                      Delete
                    </button>
                  )}
                </div>

                <p className="text-white/90 text-sm mt-1 break-words">{comment.content}</p>
              </div>
            </div>
          ))}

          {hasMore && (
            <Button
              onClick={loadMore}
              disabled={loading}
              variant="outline"
              size="sm"
              className="w-full bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              {loading ? "Loading..." : "Load More"}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
