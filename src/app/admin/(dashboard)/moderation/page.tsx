import { Metadata } from "next";
import ModerationClient from "./ModerationClient";

export const metadata: Metadata = {
  title: "Moderation Center | VentSafe Admin",
  description: "Review and resolve reported posts, comments, resources, and chat sessions",
};

export default function ModerationPage() {
  return <ModerationClient />;
}
