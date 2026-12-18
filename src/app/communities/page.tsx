"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Globe, Plus, ShieldCheck, Sparkles, Users } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { PostCard, type PostViewData } from "@/components/shared/PostCard";
import { CreateVentModal } from "@/components/shared/CreateVentModal";
import { useAuth } from "@/hooks/useAuth";
import { API_BASE_URL } from "@/config/constants";

type CommunityCategory =
  | "all"
  | "academic_pressure"
  | "anxiety"
  | "depression"
  | "relationships"
  | "family_issues"
  | "financial_stress"
  | "loneliness"
  | "career_anxiety"
  | "health_concerns"
  | "grief_and_loss"
  | "counsellor_tip"
  | "general";

interface CommunityHub {
  id: CommunityCategory;
  name: string;
  emoji: string;
  description: string;
  guideline: string;
}

const COMMUNITY_HUBS: CommunityHub[] = [
  {
    id: "all",
    name: "All Communities",
    emoji: "🌐",
    description: "Browse public vents and encouragement across every topic room on VentSafe.",
    guideline: "Kindness, empathy, and zero-judgment peer solidarity.",
  },
  {
    id: "academic_pressure",
    name: "Academic & Exam Stress",
    emoji: "📚",
    description: "Deadlines, carryover anxiety, burnout, thesis overwhelm, and GPA pressure.",
    guideline: "Share study coping tips and encourage peers without comparing grades.",
  },
  {
    id: "anxiety",
    name: "Anxiety Support",
    emoji: "😰",
    description: "Overthinking, panic episodes, social anxiety, and grounding strategies.",
    guideline: "Focus on breathing, reassurance, and calm non-alarmist responses.",
  },
  {
    id: "depression",
    name: "Depression & Recovery",
    emoji: "🌱",
    description: "Heavy days, low motivation, small wins, and steady healing.",
    guideline: "Celebrate small steps. Share crisis resources if someone sounds unsafe.",
  },
  {
    id: "relationships",
    name: "Relationships",
    emoji: "💞",
    description: "Heartbreak, boundaries, friendships, trust, and communication struggles.",
    guideline: "Respect privacy and avoid identifying third parties.",
  },
  {
    id: "family_issues",
    name: "Family Pressure",
    emoji: "🏠",
    description: "Expectations at home, family conflict, and emotional independence.",
    guideline: "Listen empathetically without escalating family hostility.",
  },
  {
    id: "financial_stress",
    name: "Financial Stress",
    emoji: "💸",
    description: "Tuition worries, upkeep pressure, side-hustle fatigue, and survival anxiety.",
    guideline: "No financial solicitation or lending requests in posts.",
  },
  {
    id: "loneliness",
    name: "Loneliness & Belonging",
    emoji: "🫂",
    description: "Feeling isolated on campus, homesickness, and finding your footing.",
    guideline: "Remind others they are seen and heard.",
  },
  {
    id: "career_anxiety",
    name: "Career & Future",
    emoji: "💼",
    description: "Post-graduation uncertainty, NYSC/internship stress, and imposter syndrome.",
    guideline: "Share realistic encouragement and constructive perspective.",
  },
  {
    id: "health_concerns",
    name: "Health & Wellbeing",
    emoji: "🩺",
    description: "Sleep trouble, chronic fatigue, and balancing physical with mental health.",
    guideline: "Do not offer medical diagnoses or prescribe medication.",
  },
  {
    id: "grief_and_loss",
    name: "Grief & Loss",
    emoji: "🕊️",
    description: "Processing bereavement, loss, and major life transitions.",
    guideline: "Hold gentle space and avoid unsolicited platitudes.",
  },
  {
    id: "counsellor_tip",
    name: "Counsellor Tips",
    emoji: "🛡️",
    description: "Verified counsellor broadcasts, mental health guidance, and coping reflections.",
    guideline: "Curated insights from approved VentSafe counsellors.",
  },
  {
    id: "general",
    name: "Open Sanctuary",
    emoji: "💬",
    description: "Anything on your mind that does not fit neatly into one topic.",
    guideline: "Keep posts anonymous and respectful of community safety.",
  },
];

export default function CommunitiesPage() {
  const { user, token, anonymousName } = useAuth();
  const [selectedHub, setSelectedHub] = useState<CommunityCategory>("all");
  const [posts, setPosts] = useState<PostViewData[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const viewerUserId = user?.id ?? "";
  const viewerRole = user?.role ?? "student";
  const activeHub =
    COMMUNITY_HUBS.find((h) => h.id === selectedHub) ?? COMMUNITY_HUBS[0];

  const fetchCommunityPosts = useCallback(
    async (hub: CommunityCategory, pageNum: number, replace: boolean) => {
      if (!token) return;
      if (pageNum === 1) setLoading(true);
      else setLoadingMore(true);

      try {
        const params = new URLSearchParams({
          page: String(pageNum),
          limit: "20",
        });
        if (hub !== "all") {
          params.set("category", hub);
        }

        const res = await fetch(`${API_BASE_URL}/posts?${params.toString()}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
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
        // Keep current posts if offline
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [token],
  );

  useEffect(() => {
    setPage(1);
    void fetchCommunityPosts(selectedHub, 1, true);
  }, [selectedHub, fetchCommunityPosts]);

  const handlePosted = (newPost: PostViewData) => {
    if (selectedHub === "all" || newPost.category === selectedHub) {
      setPosts((prev) => [newPost, ...prev]);
    } else {
      setSelectedHub(newPost.category as CommunityCategory);
    }
  };

  const handleDelete = (id: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== id));
  };

  const handleRepost = (repost: PostViewData) => {
    setPosts((prev) => [repost, ...prev]);
  };

  const defaultModalCategory =
    selectedHub === "all" || selectedHub === "counsellor_tip"
      ? "general"
      : selectedHub;

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-ventsafe-card border border-ventsafe-border rounded-ventsafe-md p-5">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-ventsafe-navy bg-ventsafe-muted px-2.5 py-1 rounded-full mb-2">
              <Globe size={13} />
              Topic Communities
            </div>
            <h1 className="text-2xl font-bold text-ventsafe-foreground">
              Find Your Safe Space
            </h1>
            <p className="text-sm text-ventsafe-foreground/60 mt-1">
              Explore anonymous topic hubs for what you&apos;re navigating right now.
            </p>
          </div>
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-ventsafe-foreground text-ventsafe-background rounded-ventsafe-sm text-sm font-semibold hover:opacity-90 transition-opacity shrink-0 cursor-pointer"
          >
            <Plus size={16} />
            {selectedHub === "all"
              ? "Vent in a Community"
              : `Post in ${activeHub.name}`}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6">
          {/* Left sidebar: Hub list */}
          <aside className="bg-ventsafe-card border border-ventsafe-border rounded-ventsafe-md p-3 h-fit space-y-1">
            <div className="px-3 py-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ventsafe-foreground/50">
              <Users size={13} />
              Community Channels
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-1">
              {COMMUNITY_HUBS.map((hub) => {
                const active = selectedHub === hub.id;
                return (
                  <button
                    key={hub.id}
                    onClick={() => setSelectedHub(hub.id)}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-ventsafe-sm text-left text-xs font-medium transition-all cursor-pointer ${
                      active
                        ? "bg-ventsafe-foreground text-ventsafe-background shadow-sm"
                        : "text-ventsafe-foreground/75 hover:bg-ventsafe-muted"
                    }`}
                  >
                    <span className="text-base leading-none shrink-0">{hub.emoji}</span>
                    <span className="truncate">{hub.name}</span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right column: Active hub banner + filtered feed */}
          <div className="space-y-4">
            <div className="bg-ventsafe-card border border-ventsafe-border rounded-ventsafe-md p-5 space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-ventsafe-muted flex items-center justify-center text-2xl shrink-0">
                    {activeHub.emoji}
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-ventsafe-foreground">
                      {activeHub.name}
                    </h2>
                    <p className="text-xs text-ventsafe-foreground/60 mt-0.5">
                      {activeHub.description}
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs text-ventsafe-foreground/65 bg-ventsafe-muted/60 border border-ventsafe-border/50 rounded-ventsafe-sm px-3 py-2">
                <ShieldCheck size={14} className="text-ventsafe-navy shrink-0" />
                <span>
                  <strong className="text-ventsafe-foreground">Hub Guideline:</strong>{" "}
                  {activeHub.guideline}
                </span>
              </div>
            </div>

            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="bg-ventsafe-card border border-ventsafe-border rounded-ventsafe-md p-4 animate-pulse"
                  >
                    <div className="h-4 bg-ventsafe-muted rounded w-1/3 mb-3" />
                    <div className="h-3 bg-ventsafe-muted rounded w-full mb-2" />
                    <div className="h-3 bg-ventsafe-muted rounded w-4/5" />
                  </div>
                ))}
              </div>
            ) : posts.length === 0 ? (
              <div className="bg-ventsafe-card border border-ventsafe-border rounded-ventsafe-md p-10 text-center space-y-3">
                <div className="text-4xl">{activeHub.emoji}</div>
                <h3 className="text-base font-semibold text-ventsafe-foreground">
                  No posts in {activeHub.name} yet
                </h3>
                <p className="text-sm text-ventsafe-foreground/55 max-w-sm mx-auto">
                  Start the conversation anonymously — your voice might help someone else feel less alone.
                </p>
                <button
                  onClick={() => setModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-ventsafe-foreground text-ventsafe-background rounded-ventsafe-tiny text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
                >
                  <Sparkles size={14} />
                  Create First Post
                </button>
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

                {hasMore && (
                  <div className="flex justify-center pt-2">
                    <button
                      disabled={loadingMore}
                      onClick={() => {
                        const next = page + 1;
                        setPage(next);
                        void fetchCommunityPosts(selectedHub, next, false);
                      }}
                      className="px-5 py-2 border border-ventsafe-border rounded-ventsafe-sm text-xs font-semibold text-ventsafe-foreground hover:border-ventsafe-navy transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      {loadingMore ? "Loading..." : "Load More Posts"}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <CreateVentModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        token={token}
        authorName={anonymousName}
        viewerRole={viewerRole}
        defaultCategory={defaultModalCategory}
        defaultPrivacy="public"
        onPosted={handlePosted}
      />
    </AppLayout>
  );
}
