import type { Metadata } from "next";
import { LegalPageLayout, type LegalSection } from "@/components/shared/LegalPageLayout";

export const metadata: Metadata = {
  title: "Privacy Policy | VentSafe",
  description:
    "How VentSafe protects your anonymity with zero-knowledge cryptography, end-to-end encrypted chat, and minimal data retention.",
};

const SECTIONS: LegalSection[] = [
  {
    title: "Zero-Knowledge Identity Architecture",
    paragraphs: [
      "VentSafe is engineered around privacy-by-design. Student accounts are created using client-side cryptographic keys (12-word BIP39 seed phrase and secp256k1 key pairs) rather than real names, phone numbers, or personal emails.",
    ],
    bullets: [
      "Your private key is encrypted locally on your device using your 4-digit PIN (PBKDF2 + AES-GCM) and is never transmitted in plaintext to our servers.",
      "Our database stores only your public key, key fingerprint, anonymous handle, and optional gender preference.",
    ],
  },
  {
    title: "End-to-End Encrypted Chat & Clinical Notes",
    paragraphs: [
      "Direct 1-on-1 conversations between students and counsellors are encrypted client-side using ECDH key agreement and AES-256-GCM before messages leave your browser.",
    ],
    bullets: [
      "Servers store only encrypted message payloads and wrapped session keys — VentSafe administrators cannot read your private chat plaintext.",
      "Counsellor clinical notes are encrypted locally with the counsellor's own vault key and are inaccessible to students or other users.",
    ],
  },
  {
    title: "Information Collected When You Use VentSafe",
    paragraphs: [
      "We collect only the minimum operational data required to run the service safely and reliably:",
    ],
    bullets: [
      "Vents, comments, mood check-ins, and resource interactions you choose to submit.",
      "Encrypted verification records (legal name, email, credentials) submitted voluntarily by counsellor applicants for admin vetting.",
      "Security logs (IP address, user-agent, session timestamps) to protect against abuse and support per-device session management.",
      "Optional Firebase Cloud Messaging (FCM) device tokens if you explicitly enable push notifications in Settings.",
      "Name, email, and message details submitted voluntarily through the Contact Support form.",
    ],
  },
  {
    title: "Data Sharing & Third Parties",
    paragraphs: [
      "VentSafe does not sell, rent, or monetize your personal or emotional data with advertisers or data brokers.",
    ],
    bullets: [
      "Offline push alerts notify your device via Firebase Cloud Messaging without including decrypted message content.",
      "Safety reports submitted by users are reviewed strictly by authorized moderators to enforce community safety.",
    ],
  },
  {
    title: "Your Rights & Account Deletion",
    paragraphs: [
      "You remain in control of your anonymous presence on VentSafe.",
    ],
    bullets: [
      "You can update your anonymous display name, revoke individual device sessions, log out of all devices, or disable push notifications from Settings.",
      "You can permanently delete your account and associated records at any time from Settings.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <LegalPageLayout
      badge="Privacy & Cryptography"
      title="Privacy Policy"
      subtitle="How VentSafe safeguards your identity, encrypted conversations, and emotional data."
      lastUpdated="December 2026"
      sections={SECTIONS}
      footerLinks={[
        { href: "/terms", label: "Terms & Conditions" },
        { href: "/counsellor-guidelines", label: "Counsellor Guidelines" },
        { href: "/contact", label: "Contact Support" },
      ]}
    />
  );
}
