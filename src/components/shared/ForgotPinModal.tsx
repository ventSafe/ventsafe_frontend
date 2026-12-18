"use client";

import { useState, useRef, useEffect } from "react";
import { KeyRound, ShieldCheck, Upload, X, Check, AlertCircle } from "lucide-react";
import { verifyRecoveryKeys, checkAccountExists } from "@/lib/auth";
import { encryptPrivateKey } from "@/lib/blockchain/keys";
import { STORAGE_KEYS } from "@/config/constants";

interface ForgotPinModalProps {
  isOpen: boolean;
  role: "student" | "counselor";
  defaultPublicKey?: string;
  onClose: () => void;
  onRecovered: (publicKey: string, encryptedPrivateKey: string) => void;
}

function parseKeysFileContent(raw: string): { publicKey?: string; privateKey?: string } {
  const privMatch = raw.match(
    /-----BEGIN PRIVATE KEY-----\s*([\s\S]*?)\s*-----END PRIVATE KEY-----/,
  );
  const pubMatch = raw.match(
    /Your Public Key[^\n]*:\s*(0x[0-9a-fA-F]+)/i,
  );

  let privateKey = privMatch?.[1]?.trim();
  let publicKey = pubMatch?.[1]?.trim();

  if (!privateKey || !publicKey) {
    const hexMatches = raw.match(/0x[0-9a-fA-F]{64,}/g) ?? [];
    for (const token of hexMatches) {
      if (token.length === 66 && !privateKey) privateKey = token;
      else if (token.length > 66 && !publicKey) publicKey = token;
    }
  }

  return { publicKey, privateKey };
}

export function ForgotPinModal({
  isOpen,
  role,
  defaultPublicKey = "",
  onClose,
  onRecovered,
}: ForgotPinModalProps) {
  const [step, setStep] = useState<"verify" | "reset">("verify");
  const [publicKey, setPublicKey] = useState(defaultPublicKey);
  const [privateKey, setPrivateKey] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [newPin, setNewPin] = useState(["", "", "", ""]);
  const [confirmPin, setConfirmPin] = useState(["", "", "", ""]);
  const [savingPin, setSavingPin] = useState(false);

  const newPinRefs = [
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
  ];
  const confirmPinRefs = [
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
  ];

  useEffect(() => {
    if (isOpen) {
      setStep("verify");
      setPublicKey(defaultPublicKey);
      setPrivateKey("");
      setNewPin(["", "", "", ""]);
      setConfirmPin(["", "", "", ""]);
      setError(null);
    }
  }, [isOpen, defaultPublicKey]);

  if (!isOpen) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const text = await file.text();
      const parsed = parseKeysFileContent(text);
      if (parsed.publicKey) setPublicKey(parsed.publicKey);
      if (parsed.privateKey) setPrivateKey(parsed.privateKey);
      if (!parsed.publicKey && !parsed.privateKey) {
        setError("Could not find VentSafe keys in this file. Paste them manually below.");
      }
    } catch {
      setError("Failed to read key backup file.");
    }
    e.target.value = "";
  };

  const handleVerifyKeys = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedPub = publicKey.trim();
    const trimmedPriv = privateKey.trim();

    if (!trimmedPub || !trimmedPriv) {
      setError("Both your Public Key and Private Key are required.");
      return;
    }

    setVerifying(true);
    setError(null);

    const res = await verifyRecoveryKeys(trimmedPub, trimmedPriv);
    if (!res.success || !res.data?.valid) {
      setVerifying(false);
      setError(
        res.error ||
          res.message ||
          "Key pair could not be verified. Check your keys and try again.",
      );
      return;
    }

    const accountInfo = await checkAccountExists(trimmedPub);
    setVerifying(false);

    if (accountInfo && !accountInfo.exists) {
      setError(
        "This key pair is valid, but no VentSafe account matches this public key.",
      );
      return;
    }

    if (accountInfo?.role) {
      const isCounsellorAccount =
        accountInfo.role === "counselor" ||
        accountInfo.role === "counsellor_pending";
      if (role === "student" && isCounsellorAccount) {
        setError(
          "This key pair belongs to a counsellor account. Please use Counsellor Login.",
        );
        return;
      }
      if (role === "counselor" && accountInfo.role === "student") {
        setError(
          "This key pair belongs to a student account. Please use Student Login.",
        );
        return;
      }
    }

    setStep("reset");
  };

  const handlePinDigit = (
    index: number,
    value: string,
    arr: string[],
    setArr: (next: string[]) => void,
    refs: React.RefObject<HTMLInputElement | null>[],
  ) => {
    if (!value) {
      const updated = [...arr];
      updated[index] = "";
      setArr(updated);
      return;
    }
    const digits = value.replace(/\D/g, "");
    if (!digits) return;
    const updated = [...arr];
    if (digits.length > 1) {
      for (let i = 0; i < digits.length && index + i < 4; i++) {
        updated[index + i] = digits[i];
      }
      setArr(updated);
      refs[Math.min(index + digits.length, 3)].current?.focus();
      return;
    }
    updated[index] = digits.slice(-1);
    setArr(updated);
    if (index < 3) refs[index + 1].current?.focus();
  };

  const handlePinKeyDown = (
    e: React.KeyboardEvent,
    index: number,
    arr: string[],
    refs: React.RefObject<HTMLInputElement | null>[],
  ) => {
    if (e.key === "Backspace" && !arr[index] && index > 0) {
      refs[index - 1].current?.focus();
    }
  };

  const handleSaveNewPin = async (e: React.FormEvent) => {
    e.preventDefault();
    const pinStr = newPin.join("");
    const confirmStr = confirmPin.join("");

    if (pinStr.length < 4) {
      setError("Please enter all 4 digits for your new PIN.");
      return;
    }
    if (pinStr !== confirmStr) {
      setError("PINs do not match.");
      return;
    }

    setSavingPin(true);
    setError(null);

    try {
      const trimmedPub = publicKey.trim();
      const trimmedPriv = privateKey.trim();
      const encrypted = await encryptPrivateKey(trimmedPriv, pinStr);

      if (role === "counselor") {
        localStorage.setItem("ventsafe-counsellor-encrypted-key", encrypted);
        localStorage.setItem("ventsafe-counsellor-public-key", trimmedPub);
      } else {
        localStorage.setItem(STORAGE_KEYS.ENCRYPTED_PRIVATE_KEY, encrypted);
        localStorage.setItem(STORAGE_KEYS.PUBLIC_KEY, trimmedPub);
        localStorage.setItem("ventsafe-student-encrypted-key", encrypted);
        localStorage.setItem("ventsafe-student-public-key", trimmedPub);
        localStorage.setItem("ventsafe-signup-private-key", encrypted);
        localStorage.setItem("ventsafe-signup-public-key", trimmedPub);
      }

      onRecovered(trimmedPub, encrypted);
    } catch {
      setError("Could not encrypt your key with the new PIN.");
    } finally {
      setSavingPin(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs px-4">
      <div className="w-full max-w-md bg-ventsafe-card border border-ventsafe-border rounded-ventsafe-lg shadow-xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-full bg-ventsafe-muted flex items-center justify-center shrink-0">
              {step === "verify" ? (
                <KeyRound size={18} className="text-ventsafe-navy" />
              ) : (
                <ShieldCheck size={18} className="text-ventsafe-navy" />
              )}
            </div>
            <div>
              <h2 className="text-base font-bold text-ventsafe-foreground">
                {step === "verify" ? "Recover Forgotten PIN" : "Set Your New 4-Digit PIN"}
              </h2>
              <p className="text-xs text-ventsafe-foreground/60">
                {step === "verify"
                  ? "Verify your saved key pair to re-encrypt your local key."
                  : "Your key pair is verified. Choose a new PIN for this device."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-ventsafe-foreground/40 hover:text-ventsafe-foreground p-1"
          >
            <X size={16} />
          </button>
        </div>

        {step === "verify" ? (
          <form onSubmit={(e) => void handleVerifyKeys(e)} className="space-y-4">
            <label className="flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-ventsafe-sm border border-dashed border-ventsafe-border hover:border-ventsafe-navy bg-ventsafe-muted/30 cursor-pointer text-xs font-medium text-ventsafe-foreground transition-colors">
              <Upload size={14} className="text-ventsafe-navy" />
              <span>Upload backup file (ventsafe-keys.txt)</span>
              <input
                type="file"
                accept=".txt,.key,.json,text/plain"
                onChange={(e) => void handleFileUpload(e)}
                className="hidden"
              />
            </label>

            <div>
              <label className="block text-xs font-medium text-ventsafe-foreground/80 mb-1">
                Public Key
              </label>
              <textarea
                value={publicKey}
                onChange={(e) => setPublicKey(e.target.value)}
                rows={2}
                placeholder="0x..."
                className="w-full px-3 py-2 bg-ventsafe-foreground/5 border border-ventsafe-border rounded-ventsafe-sm text-xs font-mono text-ventsafe-foreground focus:outline-none focus:border-ventsafe-navy resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ventsafe-foreground/80 mb-1">
                Private Key
              </label>
              <textarea
                value={privateKey}
                onChange={(e) => setPrivateKey(e.target.value)}
                rows={2}
                placeholder="0x..."
                className="w-full px-3 py-2 bg-ventsafe-foreground/5 border border-ventsafe-border rounded-ventsafe-sm text-xs font-mono text-ventsafe-foreground focus:outline-none focus:border-ventsafe-navy resize-none"
              />
            </div>

            {error && (
              <div className="flex items-start gap-2 p-2.5 rounded-ventsafe-sm bg-red-50 border border-red-200 text-xs text-red-600">
                <AlertCircle size={14} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs rounded-ventsafe-sm border border-ventsafe-border text-ventsafe-foreground hover:bg-ventsafe-muted"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={verifying || !publicKey.trim() || !privateKey.trim()}
                className="px-4 py-2 text-xs font-medium rounded-ventsafe-sm bg-ventsafe-navy text-white hover:opacity-90 disabled:opacity-40"
              >
                {verifying ? "Verifying keys..." : "Verify Key Pair"}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={(e) => void handleSaveNewPin(e)} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-ventsafe-foreground/80 mb-2 text-center">
                New 4-Digit PIN
              </label>
              <div className="flex gap-2.5 justify-center">
                {newPin.map((digit, i) => (
                  <input
                    key={i}
                    ref={newPinRefs[i]}
                    type="password"
                    inputMode="numeric"
                    value={digit}
                    onChange={(e) =>
                      handlePinDigit(i, e.target.value, newPin, setNewPin, newPinRefs)
                    }
                    onKeyDown={(e) => handlePinKeyDown(e, i, newPin, newPinRefs)}
                    className="w-12 h-12 text-center text-xl font-bold bg-ventsafe-foreground/10 border-2 border-ventsafe-border rounded-xl focus:border-ventsafe-navy focus:outline-none text-ventsafe-foreground"
                  />
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-ventsafe-foreground/80 mb-2 text-center">
                Confirm New PIN
              </label>
              <div className="flex gap-2.5 justify-center">
                {confirmPin.map((digit, i) => (
                  <input
                    key={i}
                    ref={confirmPinRefs[i]}
                    type="password"
                    inputMode="numeric"
                    value={digit}
                    onChange={(e) =>
                      handlePinDigit(
                        i,
                        e.target.value,
                        confirmPin,
                        setConfirmPin,
                        confirmPinRefs,
                      )
                    }
                    onKeyDown={(e) =>
                      handlePinKeyDown(e, i, confirmPin, confirmPinRefs)
                    }
                    className="w-12 h-12 text-center text-xl font-bold bg-ventsafe-foreground/10 border-2 border-ventsafe-border rounded-xl focus:border-ventsafe-navy focus:outline-none text-ventsafe-foreground"
                  />
                ))}
              </div>
            </div>

            {confirmPin.every((d) => d) && (
              <div
                className={`flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg ${
                  newPin.join("") === confirmPin.join("")
                    ? "text-emerald-700 bg-emerald-50 border border-emerald-200"
                    : "text-red-600 bg-red-50 border border-red-200"
                }`}
              >
                {newPin.join("") === confirmPin.join("") ? (
                  <>
                    <Check size={13} /> PINs match
                  </>
                ) : (
                  <>PINs do not match</>
                )}
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 p-2.5 rounded-ventsafe-sm bg-red-50 border border-red-200 text-xs text-red-600">
                <AlertCircle size={14} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setStep("verify");
                  setError(null);
                }}
                className="px-4 py-2 text-xs rounded-ventsafe-sm border border-ventsafe-border text-ventsafe-foreground hover:bg-ventsafe-muted"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={
                  savingPin ||
                  newPin.some((d) => !d) ||
                  confirmPin.some((d) => !d) ||
                  newPin.join("") !== confirmPin.join("")
                }
                className="px-4 py-2 text-xs font-medium rounded-ventsafe-sm bg-ventsafe-navy text-white hover:opacity-90 disabled:opacity-40"
              >
                {savingPin ? "Saving PIN..." : "Save New PIN"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
