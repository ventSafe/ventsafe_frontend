import type { Metadata } from "next";
import { LegalPageLayout, type LegalSection } from "@/components/shared/LegalPageLayout";

export const metadata: Metadata = {
  title: "Terms & Conditions | VentSafe",
  description:
    "Terms of Service governing anonymous peer support, cryptographic accounts, and community safety on VentSafe.",
};

const SECTIONS: LegalSection[] = [
  {
    title: "Acceptance of Terms",
    paragraphs: [
      "By generating cryptographic keys, creating an account, or accessing VentSafe, you agree to be bound by these Terms & Conditions and our Privacy Policy. If you do not agree, do not use the platform.",
    ],
  },
  {
    title: "Anonymous Cryptographic Accounts & Key Responsibility",
    paragraphs: [
      "VentSafe does not use traditional usernames, passwords, or email logins for standard student access. Your identity is secured by a 12-word recovery seed phrase, secp256k1 key pair, and a client-side 4-digit PIN vault.",
    ],
    bullets: [
      "You are solely responsible for safely backing up your 12-word recovery phrase and cryptographic key file.",
      "VentSafe cannot recover a lost seed phrase or decrypt your local private key without your backup.",
      "You may revoke active sessions or permanently delete your account at any time from Settings.",
    ],
  },
  {
    title: "Nature of Support & Emergency Disclaimer",
    paragraphs: [
      "VentSafe is an anonymous peer support and mental health guidance platform designed primarily for students. It is not a substitute for emergency medical intervention, hospital care, or in-person psychiatric diagnosis.",
    ],
    bullets: [
      "If you are in immediate physical danger or experiencing a life-threatening emergency, contact local emergency services or call a crisis helpline immediately (Mentally Aware Nigeria: +234 809 210 0864; Suicide Prevention Helpline: +234 806 210 6493).",
    ],
  },
  {
    title: "Community Standards & Acceptable Use",
    paragraphs: [
      "To keep VentSafe a safe space for everyone, all users must interact with empathy and respect.",
    ],
    bullets: [
      "Do not post hate speech, harassment, bullying, sexually explicit content, spam, or content that encourages self-harm or violence.",
      "Do not attempt to identify, doxx, impersonate, or stalk other anonymous users or counsellors.",
      "Do not attempt to bypass authentication, rate limits, moderation controls, or encryption boundaries.",
    ],
  },
  {
    title: "Moderation & Account Suspension",
    paragraphs: [
      "Posts, comments, resources, and chat sessions reported by community members are reviewed by authorized VentSafe moderators. VentSafe reserves the right to remove violating content, issue warnings, or deactivate accounts that breach these terms.",
    ],
  },
  {
    title: "Changes to These Terms",
    paragraphs: [
      "We may update these Terms & Conditions as VentSafe evolves. Continued use of the platform after updates take effect constitutes acceptance of the revised terms.",
    ],
  },
];

export default function TermsPage() {
  return (
    <LegalPageLayout
      badge="Legal & Platform Rules"
      title="Terms & Conditions"
      subtitle="The rules and responsibilities that keep VentSafe safe, anonymous, and supportive for students and counsellors."
      lastUpdated="December 2026"
      sections={SECTIONS}
      footerLinks={[
        { href: "/privacy-policy", label: "Privacy Policy" },
        { href: "/counsellor-guidelines", label: "Counsellor Guidelines" },
        { href: "/contact", label: "Contact Support" },
      ]}
    />
  );
}
