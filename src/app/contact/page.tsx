"use client";

import { motion } from "framer-motion";
import { Mail, MessageSquare, MapPin, Send, ArrowRight, AlertCircle } from "lucide-react";
import { useState } from "react";

import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/shared/Footer";
import { API_BASE_URL } from "@/config/constants";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [referenceId, setReferenceId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const res = await fetch(`${API_BASE_URL}/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          subject: subject.trim(),
          message: message.trim(),
        }),
      });
      const json = (await res.json()) as {
        success?: boolean;
        error?: string;
        data?: { id?: string };
      };

      if (!res.ok || !json.success) {
        setError(json.error || "Unable to send your message. Please check your details and try again.");
        return;
      }

      setReferenceId(json.data?.id ?? null);
      setSubmitted(true);
      setName("");
      setEmail("");
      setSubject("");
      setMessage("");
    } catch {
      setError("Network error while sending your message. Please try again shortly.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-ventsafe-background text-ventsafe-foreground relative flex flex-col font-sans transition-colors duration-300">
      <Header />
      {/* Background Dot Grid */}
      <div
        className="absolute inset-0 z-0 opacity-[0.15] dark:opacity-20 pointer-events-none"
        style={{
          backgroundImage: "radial-gradient(currentColor 1px, transparent 1px)",
          backgroundSize: "24px 24px",
          maskImage: "linear-gradient(to bottom, black 20%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(to bottom, black 20%, transparent 100%)",
        }}
      />

      {/* Top ambient glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-3xl h-[400px] bg-ventsafe-primary/10 rounded-full blur-[120px] pointer-events-none z-0" />

      <div className="flex-1 container mx-auto px-4 relative z-10 pt-32 pb-20">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="max-w-3xl mx-auto text-center mb-20"
        >
          <h1 className="text-4xl md:text-5xl font-medium tracking-tight mb-6 text-ventsafe-foreground/90">
            Ready to Take Control of Your Support?
          </h1>
          <p className="text-lg text-ventsafe-foreground/60">
            Have questions, feedback, or need assistance? Reach out to our team. We&apos;re here to help you navigate VentSafe securely.
          </p>
        </motion.div>

        <div className="max-w-5xl mx-auto grid lg:grid-cols-5 gap-8">
          {/* Contact Info */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="lg:col-span-2 space-y-6"
          >
            <div className="bg-ventsafe-card border border-ventsafe-border rounded-2xl p-8 relative overflow-hidden group hover:border-ventsafe-border/80 transition-colors shadow-sm">
              <div
                className="absolute inset-0 z-0 opacity-[0.05] dark:opacity-10 pointer-events-none"
                style={{
                  backgroundImage: "radial-gradient(currentColor 1px, transparent 1px)",
                  backgroundSize: "16px 16px",
                  maskImage: "linear-gradient(to right, black, transparent)",
                  WebkitMaskImage: "linear-gradient(to right, black, transparent)",
                }}
              />
              <div className="relative z-10">
                <h3 className="text-xl font-medium mb-8 text-ventsafe-foreground/90">
                  Contact Information
                </h3>

                <div className="space-y-8">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-lg bg-ventsafe-foreground/5 border border-ventsafe-border flex items-center justify-center shrink-0">
                      <Mail className="w-5 h-5 text-ventsafe-foreground/70" />
                    </div>
                    <div className="flex flex-col">
                      <h4 className="font-medium text-ventsafe-foreground/90">Email Us</h4>
                      <a
                        href="mailto:support@ventsafe.app"
                        className="text-ventsafe-foreground/60 text-sm mt-1 hover:text-ventsafe-primary transition-colors"
                      >
                        support@ventsafe.app
                      </a>
                      <a
                        href="mailto:hello@ventsafe.app"
                        className="text-ventsafe-foreground/60 text-sm hover:text-ventsafe-primary transition-colors"
                      >
                        hello@ventsafe.app
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-lg bg-ventsafe-foreground/5 border border-ventsafe-border flex items-center justify-center shrink-0">
                      <MessageSquare className="w-5 h-5 text-ventsafe-foreground/70" />
                    </div>
                    <div>
                      <h4 className="font-medium text-ventsafe-foreground/90">Live Support</h4>
                      <p className="text-ventsafe-foreground/60 text-sm mt-1">
                        Available 24/7 for critical issues
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-lg bg-ventsafe-foreground/5 border border-ventsafe-border flex items-center justify-center shrink-0">
                      <MapPin className="w-5 h-5 text-ventsafe-foreground/70" />
                    </div>
                    <div>
                      <h4 className="font-medium text-ventsafe-foreground/90">Headquarters</h4>
                      <p className="text-ventsafe-foreground/60 text-sm mt-1">
                        128 Privacy Lane, SecurCity
                      </p>
                      <p className="text-ventsafe-foreground/60 text-sm">
                        Crypto State, CS 90210
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Contact Form */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="lg:col-span-3"
          >
            <div className="bg-ventsafe-card border border-ventsafe-border rounded-2xl p-8 relative overflow-hidden group shadow-sm">
              <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-ventsafe-primary to-transparent opacity-60" />
              <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 w-2/3 h-[40px] bg-ventsafe-primary blur-[30px] opacity-20 dark:opacity-40 pointer-events-none" />

              <div
                className="absolute inset-0 z-0 opacity-[0.03] dark:opacity-5 pointer-events-none"
                style={{
                  backgroundImage: "radial-gradient(currentColor 1px, transparent 1px)",
                  backgroundSize: "16px 16px",
                }}
              />

              {submitted ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="absolute inset-0 bg-ventsafe-card flex flex-col items-center justify-center p-8 text-center z-20"
                >
                  <div className="w-16 h-16 bg-ventsafe-primary/10 text-ventsafe-primary border border-ventsafe-primary/20 rounded-2xl flex items-center justify-center mb-6">
                    <Send className="w-8 h-8" />
                  </div>
                  <h3 className="text-2xl font-medium mb-2 text-ventsafe-foreground/90">
                    Message Sent
                  </h3>
                  <p className="text-ventsafe-foreground/60 mb-3 max-w-sm">
                    Thanks for reaching out. We&apos;ve logged your inquiry and our team will get back to you securely.
                  </p>
                  {referenceId && (
                    <p className="text-xs text-ventsafe-foreground/45 font-mono mb-6">
                      Reference: {referenceId}
                    </p>
                  )}
                  <button
                    onClick={() => {
                      setSubmitted(false);
                      setReferenceId(null);
                    }}
                    className="px-6 py-2.5 bg-ventsafe-foreground/5 border border-ventsafe-border text-ventsafe-foreground/80 rounded-lg font-medium hover:bg-ventsafe-foreground/10 hover:text-ventsafe-foreground transition-colors text-sm cursor-pointer"
                  >
                    Send Another Message
                  </button>
                </motion.div>
              ) : null}

              <form onSubmit={handleSubmit} className="space-y-6 relative z-10">
                {error && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-red-300 bg-red-50 dark:bg-red-950/30 dark:border-red-800/60 px-4 py-3 text-sm text-red-700 dark:text-red-300">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label htmlFor="name" className="text-sm font-medium text-ventsafe-foreground/70">
                      Full Name
                    </label>
                    <input
                      id="name"
                      required
                      minLength={2}
                      maxLength={150}
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="John Doe"
                      className="w-full px-4 py-3 bg-ventsafe-background border border-ventsafe-border rounded-lg text-ventsafe-foreground placeholder:text-ventsafe-foreground/30 focus:outline-none focus:border-ventsafe-primary/50 focus:ring-1 focus:ring-ventsafe-primary/50 transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="email" className="text-sm font-medium text-ventsafe-foreground/70">
                      Email Address
                    </label>
                    <input
                      id="email"
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="john@example.com"
                      className="w-full px-4 py-3 bg-ventsafe-background border border-ventsafe-border rounded-lg text-ventsafe-foreground placeholder:text-ventsafe-foreground/30 focus:outline-none focus:border-ventsafe-primary/50 focus:ring-1 focus:ring-ventsafe-primary/50 transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="subject" className="text-sm font-medium text-ventsafe-foreground/70">
                    Subject
                  </label>
                  <input
                    id="subject"
                    required
                    minLength={3}
                    maxLength={255}
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="How can we help?"
                    className="w-full px-4 py-3 bg-ventsafe-background border border-ventsafe-border rounded-lg text-ventsafe-foreground placeholder:text-ventsafe-foreground/30 focus:outline-none focus:border-ventsafe-primary/50 focus:ring-1 focus:ring-ventsafe-primary/50 transition-all"
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="message" className="text-sm font-medium text-ventsafe-foreground/70">
                    Message
                  </label>
                  <textarea
                    id="message"
                    required
                    minLength={10}
                    maxLength={5000}
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Write your message here (at least 10 characters)..."
                    className="w-full px-4 py-3 bg-ventsafe-background border border-ventsafe-border rounded-lg text-ventsafe-foreground placeholder:text-ventsafe-foreground/30 focus:outline-none focus:border-ventsafe-primary/50 focus:ring-1 focus:ring-ventsafe-primary/50 transition-all resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 bg-ventsafe-primary hover:bg-ventsafe-primary/90 text-white rounded-lg font-medium flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-70 disabled:pointer-events-none group shadow-sm shadow-ventsafe-primary/30 cursor-pointer"
                >
                  {isSubmitting ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      Send Message{" "}
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </button>
              </form>
            </div>
          </motion.div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
