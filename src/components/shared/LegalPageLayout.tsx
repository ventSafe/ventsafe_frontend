import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/shared/Footer";
import { ArrowLeft, Shield } from "lucide-react";

export interface LegalSection {
  title: string;
  paragraphs: string[];
  bullets?: string[];
}

interface LegalPageLayoutProps {
  badge: string;
  title: string;
  subtitle: string;
  lastUpdated: string;
  sections: LegalSection[];
  backHref?: string;
  backLabel?: string;
  footerLinks?: { href: string; label: string }[];
}

export function LegalPageLayout({
  badge,
  title,
  subtitle,
  lastUpdated,
  sections,
  backHref = "/",
  backLabel = "Back to Home",
  footerLinks = [],
}: LegalPageLayoutProps) {
  return (
    <div className="min-h-screen bg-ventsafe-background text-ventsafe-foreground flex flex-col font-sans transition-colors duration-300">
      <Header />

      <main className="flex-1 pt-28 pb-16 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-sm text-ventsafe-foreground/60 hover:text-ventsafe-foreground transition-colors mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            {backLabel}
          </Link>

          <div className="bg-ventsafe-card border border-ventsafe-border rounded-2xl p-6 sm:p-10 shadow-sm">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-ventsafe-primary/10 text-ventsafe-primary text-xs font-semibold mb-4">
              <Shield className="w-3.5 h-3.5" />
              {badge}
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-ventsafe-foreground mb-3">
              {title}
            </h1>
            <p className="text-sm sm:text-base text-ventsafe-foreground/70 leading-relaxed mb-3">
              {subtitle}
            </p>
            <p className="text-xs text-ventsafe-foreground/45 pb-6 border-b border-ventsafe-border/60">
              Last updated: {lastUpdated}
            </p>

            <div className="divide-y divide-ventsafe-border/50">
              {sections.map((section, idx) => (
                <section key={section.title} className="py-6 first:pt-6 last:pb-2">
                  <h2 className="text-lg font-semibold text-ventsafe-foreground mb-3">
                    {idx + 1}. {section.title}
                  </h2>
                  <div className="space-y-3 text-sm text-ventsafe-foreground/75 leading-relaxed">
                    {section.paragraphs.map((p, pIdx) => (
                      <p key={pIdx}>{p}</p>
                    ))}
                    {section.bullets && section.bullets.length > 0 && (
                      <ul className="list-disc pl-5 space-y-1.5 pt-1">
                        {section.bullets.map((bullet, bIdx) => (
                          <li key={bIdx}>{bullet}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </section>
              ))}
            </div>

            {footerLinks.length > 0 && (
              <div className="mt-8 pt-6 border-t border-ventsafe-border/60 flex flex-wrap items-center gap-4 text-sm">
                {footerLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="text-ventsafe-primary hover:underline font-medium"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
