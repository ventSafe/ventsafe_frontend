import type { Metadata } from "next";
import { LegalPageLayout, type LegalSection } from "@/components/shared/LegalPageLayout";

export const metadata: Metadata = {
  title: "Counsellor Guidelines | VentSafe",
  description:
    "Ethical standards, confidentiality rules, and safeguarding guidelines for VentSafe counsellors.",
};

const SECTIONS: LegalSection[] = [
  {
    title: "Eligibility & Identity Verification",
    paragraphs: [
      "All VentSafe counsellors must complete key generation and submit accurate verification details during onboarding before receiving approved counsellor access.",
    ],
    bullets: [
      "Volunteer peer counsellors must hold an eligible student, graduate, NGO, or peer-support affiliation and submit valid supporting documentation.",
      "Professional counsellors must hold active clinical credentials from a recognized licensing body and abide by their professional code of ethics.",
      "Verification details (real name, email, and credentials) are encrypted and visible strictly to VentSafe administrators for vetting.",
    ],
  },
  {
    title: "Anonymity & Zero-Knowledge Confidentiality",
    paragraphs: [
      "VentSafe operates a double-blind privacy model. Counsellors interact using an anonymous handle and never ask students to reveal their legal identity, matriculation number, phone number, or home address.",
    ],
    bullets: [
      "Do not attempt to de-anonymize, track, or contact students outside of the VentSafe platform.",
      "Private clinical notes in ClinicUI are encrypted client-side with your own vault key; never export or share student case details externally.",
      "Never screenshot, copy, or redistribute private chat transcripts or student vents.",
    ],
  },
  {
    title: "Scope of Support & Clinical Boundaries",
    paragraphs: [
      "Peer and volunteer support on VentSafe focuses on active listening, emotional de-escalation, coping strategies, and signposting to helpful resources.",
    ],
    bullets: [
      "Volunteer counsellors must not diagnose mental health conditions, prescribe medication, or represent themselves as licensed psychiatrists.",
      "Maintain respectful, non-judgmental, trauma-informed communication at all times.",
      "Respect session boundaries; avoid dependency, romantic/personal solicitation, or financial requests.",
    ],
  },
  {
    title: "Crisis & Safeguarding Protocol",
    paragraphs: [
      "If a student expresses imminent self-harm, suicidal intent, or acute danger, prioritize immediate safety while remaining calm and supportive.",
    ],
    bullets: [
      "Share emergency Nigerian crisis helplines immediately (Mental Health Foundation Nigeria: +234 818 886 0000; Suicide Prevention Helpline: +234 806 210 6493; Mentally Aware Nigeria: +234 809 210 0864).",
      "Encourage the student to contact local emergency services, campus health centres, or trusted support nearby.",
      "Use the in-app report/escalation tools if a conversation involves severe abuse, harassment, or threats of harm.",
    ],
  },
  {
    title: "Prohibited Conduct & Enforcement",
    paragraphs: [
      "Violations of these guidelines may result in immediate suspension or permanent revocation of counsellor privileges.",
    ],
    bullets: [
      "Harassment, discrimination, shaming, unsolicited religious/ideological coercion, or victim-blaming are strictly prohibited.",
      "Sharing harmful misinformation or encouraging self-harm results in immediate account deactivation and audit logging.",
    ],
  },
];

export default function CounsellorGuidelinesPage() {
  return (
    <LegalPageLayout
      badge="Counsellor Code of Conduct"
      title="Counsellor Guidelines"
      subtitle="Standards of care, confidentiality, and safety that every volunteer and professional counsellor upholds on VentSafe."
      lastUpdated="December 2026"
      sections={SECTIONS}
      backHref="/signup/counsellor"
      backLabel="Back to Counsellor Signup"
      footerLinks={[
        { href: "/terms", label: "Terms & Conditions" },
        { href: "/privacy-policy", label: "Privacy Policy" },
        { href: "/onboarding/counsellor", label: "Counsellor Onboarding" },
      ]}
    />
  );
}
