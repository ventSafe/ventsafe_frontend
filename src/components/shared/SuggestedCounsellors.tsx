"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles, ShieldCheck, ChevronDown, ChevronRight, Users,
} from "lucide-react";
import Link from "next/link";
import { API_BASE_URL } from "@/config/constants";
import { getInitials } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────

interface CounsellorEntry {
  id: string;
  anonymous_name: string;
  tier: "volunteer" | "professional";
  specialisations: string[];
  is_online: boolean;
  is_following: boolean;
  follower_count: number;
}

interface SuggestedCounsellorsProps {
  token: string;
  /** The category of the student's most recent vent, if known */
  recentCategory?: string;
}

// ─── Category → Specialisation Map ───────────────────────────────────────────

const CATEGORIES = [
  { value: "general",           label: "General",          emoji: "💬" },
  { value: "academic_pressure", label: "Academic",         emoji: "📚" },
  { value: "financial_stress",  label: "Financial",        emoji: "💸" },
  { value: "relationships",     label: "Relationships",    emoji: "💞" },
  { value: "family_issues",     label: "Family",           emoji: "🏠" },
  { value: "health_concerns",   label: "Health",           emoji: "🩺" },
  { value: "career_anxiety",    label: "Career",           emoji: "💼" },
  { value: "loneliness",        label: "Loneliness",       emoji: "🫂" },
];

const CATEGORY_TO_SPECIALISATIONS: Record<string, string[]> = {
  general:           ["Anxiety", "Depression", "Grief & Loss"],
  academic_pressure: ["Academic Stress", "Career Anxiety"],
  financial_stress:  ["Academic Stress", "Career Anxiety"],
  relationships:     ["Relationships", "Family Issues"],
  family_issues:     ["Family Issues", "Relationships"],
  health_concerns:   ["Trauma", "Anxiety", "Depression"],
  career_anxiety:    ["Career Anxiety", "Academic Stress"],
  loneliness:        ["Loneliness", "Depression", "Anxiety"],
};

// ─── Component ────────────────────────────────────────────────────────────────

export function SuggestedCounsellors({
  token,
  recentCategory,
}: SuggestedCounsellorsProps) {
  const defaultCat = recentCategory && CATEGORY_TO_SPECIALISATIONS[recentCategory]
    ? recentCategory
    : "general";

  const [selectedCategory, setSelectedCategory] = useState(defaultCat);
  const [counsellors, setCounsellors] = useState<CounsellorEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const fetchCounsellors = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE_URL}/counsellors/online`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json()) as {
        success: boolean;
        data: { counsellors: CounsellorEntry[] };
      };
      if (data.success) setCounsellors(data.data.counsellors);
    } catch (err) {
      console.error("Failed to fetch suggested counsellors:", err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void fetchCounsellors();
  }, [fetchCounsellors]);

  // Update selected category when the parent's recentCategory changes
  useEffect(() => {
    if (recentCategory && CATEGORY_TO_SPECIALISATIONS[recentCategory]) {
      setSelectedCategory(recentCategory);
    }
  }, [recentCategory]);

  const handleFollow = async (counsellorId: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/counsellors/${counsellorId}/follow`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json()) as {
        success: boolean;
        data: { following: boolean };
      };
      if (data.success) {
        setCounsellors((prev) =>
          prev.map((c) =>
            c.id === counsellorId ? { ...c, is_following: data.data.following } : c
          )
        );
      }
    } catch (err) {
      console.error("Follow failed:", err);
    }
  };

  const targetSpecs = CATEGORY_TO_SPECIALISATIONS[selectedCategory] || [];
  const matched = counsellors.filter(
    (c) =>
      c.specialisations &&
      c.specialisations.some((spec) =>
        targetSpecs.some((ts) => ts.toLowerCase() === spec.toLowerCase())
      )
  );

  const selectedCat = CATEGORIES.find((c) => c.value === selectedCategory);

  return (
    <div className="bg-ventsafe-card border border-ventsafe-border rounded-ventsafe-md p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-bold text-ventsafe-foreground flex items-center gap-1.5">
          <Sparkles
            size={14}
            className="text-ventsafe-navy animate-pulse"
          />
          Suggested Counsellors
        </h3>
        <Link
          href="/available-counsellors"
          className="flex items-center gap-0.5 text-[11px] text-ventsafe-navy font-medium hover:underline"
        >
          See all <ChevronRight size={11} />
        </Link>
      </div>

      {/* Category Selector */}
      <div className="relative mb-3">
        <button
          onClick={() => setDropdownOpen((o) => !o)}
          className="w-full flex items-center justify-between px-3 py-2 bg-ventsafe-muted/40 border border-ventsafe-border/50 rounded-ventsafe-sm text-xs text-ventsafe-foreground hover:border-ventsafe-navy transition-colors"
        >
          <span className="flex items-center gap-1.5">
            <span>{selectedCat?.emoji}</span>
            <span className="font-medium">{selectedCat?.label}</span>
          </span>
          <ChevronDown
            size={12}
            className={`text-ventsafe-foreground/40 transition-transform ${dropdownOpen ? "rotate-180" : ""}`}
          />
        </button>

        <AnimatePresence>
          {dropdownOpen && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="absolute top-full left-0 right-0 mt-1 bg-ventsafe-card border border-ventsafe-border rounded-ventsafe-sm shadow-lg z-20 overflow-hidden"
            >
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.value}
                  onClick={() => {
                    setSelectedCategory(cat.value);
                    setDropdownOpen(false);
                  }}
                  className={`w-full flex items-center gap-2 px-3 py-2 text-xs text-left transition-colors ${
                    selectedCategory === cat.value
                      ? "bg-ventsafe-navy/10 text-ventsafe-navy font-semibold"
                      : "text-ventsafe-foreground/70 hover:bg-ventsafe-muted"
                  }`}
                >
                  <span>{cat.emoji}</span>
                  {cat.label}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Hint: based on recent vent */}
      {recentCategory && recentCategory === selectedCategory && (
        <p className="text-[10px] text-ventsafe-foreground/40 mb-2 italic">
          Based on your recent vent
        </p>
      )}

      {/* Results */}
      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-3 animate-pulse">
              <div className="w-9 h-9 rounded-full bg-ventsafe-muted shrink-0" />
              <div className="space-y-1.5 flex-1">
                <div className="h-2.5 bg-ventsafe-muted rounded w-24" />
                <div className="h-2 bg-ventsafe-muted rounded w-16" />
              </div>
            </div>
          ))}
        </div>
      ) : matched.length === 0 ? (
        <div className="text-center py-4">
          <Users size={22} className="mx-auto text-ventsafe-foreground/20 mb-1.5" />
          <p className="text-xs text-ventsafe-foreground/40">
            No online specialists for{" "}
            <span className="font-medium">{selectedCat?.label}</span> right now.
          </p>
          <Link
            href="/available-counsellors"
            className="mt-2 inline-block text-[11px] text-ventsafe-navy font-medium hover:underline"
          >
            View all counsellors
          </Link>
        </div>
      ) : (
        <div className="space-y-2">
          <AnimatePresence mode="popLayout">
            {matched.slice(0, 4).map((c) => (
              <motion.div
                key={c.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ type: "spring", stiffness: 300, damping: 28 }}
                className="flex items-center gap-3"
              >
                {/* Avatar */}
                <div className="relative shrink-0">
                  <div className="w-9 h-9 rounded-full bg-ventsafe-foreground text-ventsafe-background flex items-center justify-center text-sm font-bold">
                    {getInitials(c.anonymous_name)}
                  </div>
                  <div
                    className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-ventsafe-card ${
                      c.is_online ? "bg-green-500" : "bg-gray-300"
                    }`}
                  />
                </div>

                {/* Info */}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-ventsafe-foreground truncate">
                    {c.anonymous_name}
                  </p>
                  <div className="flex items-center gap-1 mt-0.5">
                    <ShieldCheck size={9} className="text-ventsafe-navy shrink-0" />
                    <p className="text-[10px] text-ventsafe-foreground/50 truncate">
                      {c.specialisations.slice(0, 2).join(", ")}
                    </p>
                  </div>
                </div>

                {/* Follow button */}
                <button
                  onClick={() => void handleFollow(c.id)}
                  className={`shrink-0 text-[10px] px-2.5 py-1 rounded-full font-semibold border transition-colors cursor-pointer ${
                    c.is_following
                      ? "bg-ventsafe-foreground text-ventsafe-background border-ventsafe-foreground"
                      : "border-ventsafe-border text-ventsafe-foreground/70 hover:border-ventsafe-navy"
                  }`}
                >
                  {c.is_following ? "Following" : "Follow"}
                </button>
              </motion.div>
            ))}
          </AnimatePresence>

          {matched.length > 4 && (
            <Link
              href="/available-counsellors"
              className="flex items-center gap-1 text-[11px] text-ventsafe-navy font-medium mt-1 hover:underline"
            >
              +{matched.length - 4} more specialists <ChevronRight size={11} />
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
