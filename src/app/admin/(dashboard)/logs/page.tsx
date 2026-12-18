import { Metadata } from "next";
import LogsClient from "./LogsClient";

export const metadata: Metadata = {
  title: "Security Logs | VentSafe Admin",
  description: "Review authentication and security audit logs",
};

export default function LogsPage() {
  return <LogsClient />;
}
