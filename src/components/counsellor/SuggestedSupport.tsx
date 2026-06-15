"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Target, MessageSquare, ChevronRight, BookOpen } from "lucide-react";
import Link from "next/link";
import { API_BASE_URL } from "@/config/constants";

// ─── Types ────────────────────────────────────────────────────────────────────

interface SuggestedPost {
  id: string;
  content: string;
  category: string;
  created_at: string;
  comments_count: number;
  likes_count: number;
  matchedSpec?: string;
}

interface CounsellorProfile {
  specialisations: string[];
}

interface SuggestedSupportProps {
  token: string;
}

// ─── Category → Specialisation Map (inverted for posts → specs) ──────────────

const POST_CATEGORY_TO_SPEC: Record<string, string[]> = {
  general:           ["Anxiety", "Depression", "Grief & Loss", "Crisis Support"],
  academic_pressure: ["Academic Stress", "Career Anxiety"],
  financial_stress:  ["Academic Stress", "Career Anxiety"],
  relationships:     ["Relationships", "Family Issues"],
  family_issues:     ["Family Issues", "Relationships"],
  health_concerns:   ["Trauma", "Anxiety", "Depression"],
  career_anxiety:    ["Career Anxiety", "Academic Stress"],
  loneliness:        ["Loneliness", "Depression", "Anxiety"],
};

const CATEGORY_LABELS: Record<string, string> = {
  general:           "General",
  academic_pressure: "Academic Pressure",
  financial_stress:  "Financial Stress",
  relationships:     "Relationships",
  family_issues:     "Family Issues",
  health_concerns:   "Health Concerns",
  career_anxiety:    "Career Anxiety",
  loneliness:        "Loneliness",
};

const CATEGORY_COLORS: Record<string, string> = {
  general:           "bg-ventsafe-muted/50 text-ventsafe-foreground/70",
  academic_pressure: "bg-blue-100 text-blue-700",
  financial_stress:  "bg-yellow-100 text-yellow-700",
  relationships:     "bg-pink-100 text-pink-700",
  family_issues:     "bg-orange-100 text-orange-700",
  health_concerns:   "bg-green-100 text-green-700",
  career_anxiety:    "bg-purple-100 text-purple-700",
  loneliness:        "bg-indigo-100 text-indigo-700",
};

// ─── Component ────────────────────────────────────────────────────────────────

export function SuggestedSupport({ token }: SuggestedSupportProps) {
  const [posts, setPosts] = useState<SuggestedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [specialisations, setSpecialisations] = useState<string[]>([]);

  // Fetch the counsellor's own profile to get their specialisations
  useEffect(() => {
    if (!token) return;
    fetch(`${API_BASE_URL}/counsellors/status`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data: any) => {
        const specs: string[] = data?.data?.specialisations ?? [];
        setSpecialisations(specs);
      })
      .catch(() => setSpecialisations([]));
  }, [token]);

  // Fetch recent public posts, then filter by specialisations
  const fetchPosts = useCallback(async () => {
    if (!token || specialisations.length === 0) return;
    try {
      const res = await fetch(`${API_BASE_URL}/posts?page=1&limit=40`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json()) as {
        success: boolean;
        data: { posts: SuggestedPost[] };
      };

      if (data.success) {
        // Filter posts whose category maps to a specialisation this counsellor has
          const matched = data.data.posts
          .map((post) => {
            const specsForCat = POST_CATEGORY_TO_SPEC[post.category] || [];
            const matchedSpec = specsForCat.find((s) =>
              specialisations.some((cs) => cs.toLowerCase() === s.toLowerCase())
            );
            return matchedSpec ? { ...post, matchedSpec } : null;
          })
          .filter((p) => p !== null) as SuggestedPost[];

        setPosts(matched.slice(0, 6));
      }
    } catch (err) {
      console.error("Failed to fetch suggested vents:", err);
    } finally {
      setLoading(false);
    }
  }, [token, specialisations]);

  useEffect(() => {
    void fetchPosts();
  }, [fetchPosts]);

  // Wait until we know the specialisations before showing loading state
  if (!loading && specialisations.length === 0) {
    return (
      <div className="bg-ventsafe-card border border-ventsafe-border rounded-ventsafe-md p-5">
        <div className="flex items-center gap-2 mb-3">
          <Target size={15} className="text-ventsafe-navy" />
          <h3 className="text-sm font-bold text-ventsafe-foreground">
            Vents to Support
          </h3>
        </div>
        <p className="text-xs text-ventsafe-foreground/50 leading-relaxed">
          Complete your counsellor profile and add your specialisations to see
          students who need your expertise.
        </p>
        <Link
          href="/available-counsellors"
          className="mt-3 flex items-center gap-1 text-[11px] text-ventsafe-navy font-medium hover:underline"
        >
          Update Profile <ChevronRight size={11} />
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-ventsafe-card border border-ventsafe-border rounded-ventsafe-md p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-1">
        <h3 className="text-sm font-bold text-ventsafe-foreground flex items-center gap-1.5">
          <Target size={14} className="text-ventsafe-navy" />
          Vents to Support
        </h3>
        <Link
          href="/vent-space"
          className="flex items-center gap-0.5 text-[11px] text-ventsafe-navy font-medium hover:underline"
        >
          See all <ChevronRight size={11} />
        </Link>
      </div>
      <p className="text-[10px] text-ventsafe-foreground/40 mb-3">
        Matching your specialisations:{" "}
        <span className="font-medium text-ventsafe-foreground/60">
          {specialisations.slice(0, 3).join(", ")}
          {specialisations.length > 3 ? ` +${specialisations.length - 3}` : ""}
        </span>
      </p>

      {/* Content */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse space-y-1.5">
              <div className="h-3 bg-ventsafe-muted rounded w-16" />
              <div className="h-2.5 bg-ventsafe-muted rounded" />
              <div className="h-2.5 bg-ventsafe-muted rounded w-4/5" />
            </div>
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="text-center py-6">
          <BookOpen size={24} className="mx-auto text-ventsafe-foreground/20 mb-2" />
          <p className="text-xs text-ventsafe-foreground/40">
            No recent vents matching your specialisations.
          </p>
          <p className="text-[10px] text-ventsafe-foreground/30 mt-1">
            Students are anonymous — your support matters anyway.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence>
            {posts.map((post, i) => (
              <motion.div
                key={post.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06, type: "spring", stiffness: 280, damping: 26 }}
                className="border border-ventsafe-border/60 rounded-ventsafe-sm p-3 hover:border-ventsafe-navy/40 transition-colors group"
              >
                {/* Match badge */}
                {post.matchedSpec && (
                  <div className="flex items-center gap-1 mb-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-ventsafe-navy/70" />
                    <span className="text-[9px] font-semibold text-ventsafe-navy/80 uppercase tracking-wide">
                      Matches · {post.matchedSpec}
                    </span>
                  </div>
                )}

                {/* Category badge */}
                <span
                  className={`inline-block text-[9px] font-semibold px-2 py-0.5 rounded-full mb-1.5 ${
                    CATEGORY_COLORS[post.category] ?? "bg-ventsafe-muted/50 text-ventsafe-foreground/60"
                  }`}
                >
                  {CATEGORY_LABELS[post.category] ?? post.category}
                </span>

                {/* Post excerpt */}
                <p className="text-xs text-ventsafe-foreground/75 leading-relaxed line-clamp-3">
                  {post.content}
                </p>

                {/* Footer */}
                <div className="flex items-center justify-between mt-2">
                  <div className="flex items-center gap-3 text-[10px] text-ventsafe-foreground/40">
                    <span className="flex items-center gap-0.5">
                      <MessageSquare size={9} />
                      {post.comments_count}
                    </span>
                  </div>
                  <Link
                    href="/vent-space"
                    className="text-[10px] text-ventsafe-navy font-medium opacity-0 group-hover:opacity-100 transition-opacity hover:underline flex items-center gap-0.5"
                  >
                    Respond <ChevronRight size={10} />
                  </Link>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
