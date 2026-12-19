"use client";

import { useState, useEffect, useCallback, useRef, Suspense } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { ChevronRight, X } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { PostCard, type PostViewData } from "@/components/shared/PostCard";
import { CreateVentModal } from "@/components/shared/CreateVentModal";
import { MoodSection } from "@/components/shared/MoodSection";
import { AvailableUsers } from "@/components/shared/AvailableUsers";
import { SuggestedCounsellors } from "@/components/shared/SuggestedCounsellors";
import { SuggestedSupport } from "@/components/counsellor/SuggestedSupport";
import { useAuth } from "@/hooks/useAuth";
import { API_BASE_URL } from "@/config/constants";


// ─── Types ────────────────────────────────────────────────────────────────────

interface QuickResource {
  id: string;
  title: string;
  category: string;
  is_published?: boolean;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const CATEGORY_LABELS: Record<string, string> = {
  anxiety: "Anxiety", depression: "Depression", academic: "Academic",
  financial: "Financial", relationships: "Relationships", family: "Family",
  health: "Health", crisis: "Crisis", general: "General",
};

// ─── Page ─────────────────────────────────────────────────────────────────────

function VentSpaceContent() {
  const { user, token, anonymousName } = useAuth();
  const searchParams = useSearchParams();
  const router = useRouter();
  const sharedPostId = searchParams.get("post");
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);


  const [posts, setPosts] = useState<PostViewData[]>([]);
  const [sharedPost, setSharedPost] = useState<PostViewData | null>(null);
  const [sharedPostError, setSharedPostError] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [quickResources, setQuickResources] = useState<QuickResource[]>([]);
  const loaderRef = useRef<HTMLDivElement>(null);

  const viewerUserId = user?.id ?? "";
  const viewerRole = user?.role ?? "student";
  const isCounsellor = viewerRole === "counselor";

  // Fetch deep-linked shared post when ?post=<id> is present
  useEffect(() => {
    if (!token || !sharedPostId) {
      setSharedPost(null);
      setSharedPostError(false);
      return;
    }
    let cancelled = false;
    fetch(`${API_BASE_URL}/posts/${sharedPostId}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((res: { success: boolean; data?: { post: PostViewData } }) => {
        if (cancelled) return;
        if (res.success && res.data?.post) {
          setSharedPost(res.data.post);
          setSharedPostError(false);
        } else {
          setSharedPost(null);
          setSharedPostError(true);
        }
      })
      .catch(() => {
        if (!cancelled) setSharedPostError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [token, sharedPostId]);

  // Track the student's most recent post category for smart suggestions
  const recentCategory = (!isCounsellor && posts.length > 0)
    ? posts.find((p) => p.author_id === viewerUserId)?.category
    : undefined;


  // ── Fetch feed ──────────────────────────────────────────────────────────────

  const fetchPosts = useCallback(
    async (pageNum: number, replace = false) => {
      if (!token) return;
      if (pageNum === 1) setLoading(true);
      else setLoadingMore(true);

      try {
        const res = await fetch(
          `${API_BASE_URL}/posts?page=${pageNum}&limit=20`,
          { headers: { Authorization: `Bearer ${token}` } },
        );
        const data = (await res.json()) as {
          success: boolean;
          data: { posts: PostViewData[]; hasMore: boolean };
        };
        if (data.success) {
          setPosts((prev) =>
            replace ? data.data.posts : [...prev, ...data.data.posts],
          );
          setHasMore(data.data.hasMore);
        }
      } catch {
        // Network error — show empty state
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [token],
  );

  useEffect(() => { void fetchPosts(1, true); }, [fetchPosts]);

  // ── Fetch quick resources ────────────────────────────────────────────────────

  useEffect(() => {
    if (!token) return;
    fetch(`${API_BASE_URL}/resources?limit=3`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then(
        (data: {
          success: boolean;
          data: { resources: QuickResource[] };
        }) => {
          if (data.success) {
            setQuickResources(
              data.data.resources.filter((r) => r.is_published !== false).slice(0, 3),
            );
          }
        },
      )
      .catch(() => { });
  }, [token]);

  // ── Infinite scroll ─────────────────────────────────────────────────────────

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore && !loading) {
          const nextPage = page + 1;
          setPage(nextPage);
          void fetchPosts(nextPage);
        }
      },
      { threshold: 0.5 },
    );
    const el = loaderRef.current;
    if (el) observer.observe(el);
    return () => { if (el) observer.unobserve(el); };
  }, [hasMore, loadingMore, loading, page, fetchPosts]);

  // ── Handlers ─────────────────────────────────────────────────────────────────

  const handlePosted = (newPost: PostViewData) => {
    setPosts((prev) => [newPost, ...prev]);
  };

  const handleDelete = (id: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== id));
  };

  const handleRepost = (repost: PostViewData) => {
    setPosts((prev) => [repost, ...prev]);
  };

  // ── Composer copy (Point 3 & 6) ─────────────────────────────────────────────
  // Students → "Start a vent"
  // Counsellors → "Motivate a student"
  const composerPlaceholder = isCounsellor
    ? "Motivate a student"
    : "Start a vent";

  const composerSubTexts = isCounsellor
    ? [
      "Share words of encouragement.",
      "Post a resource or tip.",
      "Reach out to the community.",
    ]
    : [
      "How are you feeling today?",
      "Tell your recovery story.",
      "Express yourself. No Judgment here.",
    ];

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-6">

          {/* ── LEFT COLUMN ──────────────────────────────────────────────── */}
          <div className="space-y-4">

            {/* ── Composer (Point 6) ── */}
            <div className="bg-ventsafe-card border border-ventsafe-border rounded-ventsafe-md p-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-ventsafe-foreground text-ventsafe-background flex items-center justify-center text-sm font-bold shrink-0">
                  {hasMounted ? anonymousName.charAt(0) : ""}
                </div>
                <button
                  onClick={() => setModalOpen(true)}
                  className="flex-1 text-left px-4 py-2.5 bg-ventsafe-muted rounded-ventsafe-full text-sm text-ventsafe-foreground/40 hover:bg-ventsafe-border/30 transition-colors"
                >
                  {composerPlaceholder}
                </button>
              </div>
              <div className="flex items-center gap-4 mt-2 ml-12">
                {composerSubTexts.map((t) => (
                  <span key={t} className="text-[11px] text-ventsafe-foreground/40">
                    {t}
                  </span>
                ))}
              </div>
            </div>

            {/* ── Shared post highlight (from ?post=<id>) ── */}
            {sharedPostId && (sharedPost || sharedPostError) && (
              <div className="space-y-2 border-2 border-ventsafe-primary/40 rounded-ventsafe-md p-3 bg-ventsafe-primary/5">
                <div className="flex items-center justify-between text-xs font-semibold text-ventsafe-foreground/75 px-1">
                  <span>
                    {sharedPostError
                      ? "Shared post is unavailable or private."
                      : "Viewing shared post"}
                  </span>
                  <button
                    onClick={() => {
                      setSharedPost(null);
                      setSharedPostError(false);
                      router.replace("/vent-space");
                    }}
                    className="inline-flex items-center gap-1 text-ventsafe-foreground/60 hover:text-ventsafe-foreground cursor-pointer"
                  >
                    <X size={13} /> Clear
                  </button>
                </div>
                {sharedPost && (
                  <PostCard
                    key={`shared-${sharedPost.id}`}
                    post={sharedPost}
                    viewerUserId={viewerUserId}
                    viewerRole={viewerRole}
                    token={token}
                    onDelete={(id) => {
                      setSharedPost(null);
                      handleDelete(id);
                      router.replace("/vent-space");
                    }}
                    onRepost={handleRepost}
                    viewerName={anonymousName}
                  />
                )}
              </div>
            )}

            {/* ── Feed ── */}
            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="bg-ventsafe-card border border-ventsafe-border rounded-ventsafe-md p-4 animate-pulse">
                    <div className="flex gap-3 mb-3">
                      <div className="w-9 h-9 rounded-full bg-ventsafe-muted" />
                      <div className="space-y-1.5 flex-1">
                        <div className="h-3 bg-ventsafe-muted rounded w-24" />
                        <div className="h-2.5 bg-ventsafe-muted rounded w-16" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="h-3 bg-ventsafe-muted rounded" />
                      <div className="h-3 bg-ventsafe-muted rounded w-4/5" />
                      <div className="h-3 bg-ventsafe-muted rounded w-3/5" />
                    </div>
                  </div>
                ))}
              </div>
            ) : posts.length === 0 ? (
              /* ── Point 3: Role-aware empty state ── */
              <div className="bg-ventsafe-card border border-ventsafe-border rounded-ventsafe-md p-8 text-center space-y-3">
                <div className="text-4xl">{isCounsellor ? "🌱" : "💬"}</div>
                <p className="text-base font-semibold text-ventsafe-foreground">
                  {isCounsellor ? "No post yet" : "Nothing here yet"}
                </p>
                <p className="text-sm text-ventsafe-foreground/50 leading-relaxed max-w-xs mx-auto">
                  {isCounsellor
                    ? "Be the first to motivate a student. Your words could make all the difference."
                    : "You haven't posted anything yet, and none of the counsellors you follow have posted either."}
                </p>
                <div className="flex gap-3 justify-center pt-1">
                  {/* Point 3: CTA text changes per role */}
                  <button
                    onClick={() => setModalOpen(true)}
                    className="px-5 py-2 bg-ventsafe-foreground text-ventsafe-background rounded-ventsafe-tiny font-medium text-sm hover:opacity-90 transition-opacity"
                  >
                    {isCounsellor ? "Motivate a student" : "Start a vent"}
                  </button>
                  {!isCounsellor && (
                    <Link
                      href="/available-counsellors"
                      className="px-5 py-2 border border-ventsafe-border text-ventsafe-foreground rounded-ventsafe-tiny font-medium text-sm hover:border-ventsafe-navy transition-colors"
                    >
                      Follow a counsellor
                    </Link>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <AnimatePresence initial={false}>
                  {posts.map((post) => (
                    <PostCard
                      key={`${post.id}-${post.reposted_by_id ?? "direct"}`}
                      post={post}
                      viewerUserId={viewerUserId}
                      viewerRole={viewerRole}
                      token={token}
                      onDelete={handleDelete}
                      onRepost={handleRepost}
                      viewerName={anonymousName}
                    />
                  ))}
                </AnimatePresence>

                <div ref={loaderRef} className="py-2">
                  {loadingMore && (
                    <div className="flex justify-center py-4">
                      <div className="spinner" />
                    </div>
                  )}
                  {!hasMore && posts.length > 0 && (
                    <p className="text-center text-xs text-ventsafe-foreground/30 py-4">
                      You&apos;ve reached the end
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* ── RIGHT COLUMN ─────────────────────────────────────────────── */}
          <div className="space-y-4">

            {/* ── How Are You Today + Available Users ── */}
            <MoodSection token={token} viewerRole={viewerRole} />
            <div className="bg-ventsafe-card border border-ventsafe-border rounded-ventsafe-md p-4">
              <AvailableUsers token={token} viewerRole={viewerRole} />
            </div>

            {/* ── Suggested Counsellors (students) / Suggested Support (counsellors) ── */}
            {!isCounsellor ? (
              <SuggestedCounsellors
                token={token}
                recentCategory={recentCategory}
              />
            ) : (
              <SuggestedSupport token={token} />
            )}

            {/* ── Quick Resources (Point 4) ── */}
            <div className="bg-ventsafe-card border border-ventsafe-border rounded-ventsafe-md p-4">
              <h3 className="text-sm font-bold text-ventsafe-foreground mb-3">
                Quick Resources
              </h3>
              {quickResources.length === 0 ? (
                <>
                  <p className="text-xs text-ventsafe-foreground/40 mb-3">
                    {isCounsellor
                      ? "No resources created yet."
                      : "No resources yet."}
                  </p>
                  <Link
                    href="/resources"
                    className="flex items-center gap-1 text-xs text-ventsafe-navy font-medium hover:underline"
                  >
                    {/* Point 4: "Be the first" for counsellors if no resources */}
                    {isCounsellor ? "Be the first to create one" : "View All Resources"}{" "}
                    <ChevronRight size={12} />
                  </Link>
                </>
              ) : (
                <>
                  <div className="space-y-2">
                    {quickResources.map((r) => (
                      <Link
                        key={r.id}
                        href="/resources"
                        className="block border border-ventsafe-border rounded-ventsafe-sm p-3 hover:border-ventsafe-navy transition-colors"
                      >
                        <p className="text-sm font-medium text-ventsafe-foreground leading-snug">
                          {r.title}
                        </p>
                        <p className="text-xs text-ventsafe-foreground/50 mt-0.5 capitalize">
                          {CATEGORY_LABELS[r.category] ?? r.category}
                        </p>
                      </Link>
                    ))}
                  </div>
                  {/* Point 4: "Create a resource" CTA for counsellors if resources exist */}
                  <Link
                    href="/resources"
                    className="flex items-center gap-1 text-xs text-ventsafe-navy font-medium mt-3 hover:underline"
                  >
                    {isCounsellor ? "Create a resource" : "View All Resources"}{" "}
                    <ChevronRight size={12} />
                  </Link>
                </>
              )}
            </div>

            {/* ── Communities Banner ── */}
            <div className="bg-ventsafe-card border border-ventsafe-border rounded-ventsafe-md p-5 space-y-2 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-10 text-6xl pointer-events-none">🌐</div>
              <h3 className="font-bold text-sm leading-tight text-ventsafe-foreground relative z-10">
                View Different Communities on VentSafe
              </h3>
              <p className="text-xs text-ventsafe-foreground/60 leading-relaxed relative z-10">
                Connect with others going through similar experiences.
              </p>
              <Link
                href="/communities"
                className="block w-full py-2.5 bg-ventsafe-foreground text-ventsafe-background rounded-ventsafe-sm text-xs font-semibold hover:opacity-90 transition-opacity mt-3 text-center relative z-10 shadow-sm"
              >
                Explore Communities
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Create Vent Modal */}
      <CreateVentModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        token={token}
        authorName={anonymousName}
        viewerRole={viewerRole}
        onPosted={handlePosted}
      />
    </AppLayout>
  );
}

export default function VentSpacePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-ventsafe-background flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-ventsafe-border border-t-ventsafe-navy rounded-full animate-spin" />
        </div>
      }
    >
      <VentSpaceContent />
    </Suspense>
  );
}