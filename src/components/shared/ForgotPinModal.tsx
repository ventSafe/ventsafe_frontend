"use client";

import { useState, useRef, useEffect } from "react";
import { KeyRound, ShieldCheck, Upload, X, Check, AlertCircle, Lock } from "lucide-react";
import { verifyRecoveryKeys, checkAccountExists } from "@/lib/auth";
import {
  decryptPrivateKey,
  encryptPrivateKey,
  getStoredKeysForRole,
  saveEncryptedIdentityForRole,
} from "@/lib/blockchain/keys";

interface ForgotPinModalProps {
  isOpen: boolean;
  role: "student" | "counselor";
  mode?: "recover" | "change";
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

function PinInputRow({
  label,
  values,
  onChange,
}: {
  label: string;
  values: string[];
  onChange: (next: string[]) => void;
}) {
  const refs = [
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
  ];

  const handleDigit = (index: number, raw: string) => {
    if (!raw) {
      const updated = [...values];
      updated[index] = "";
      onChange(updated);
      return;
    }
    const digits = raw.replace(/\D/g, "");
    if (!digits) return;
    const updated = [...values];
    if (digits.length > 1) {
      for (let i = 0; i < digits.length && index + i < 4; i++) {
        updated[index + i] = digits[i];
      }
      onChange(updated);
      refs[Math.min(index + digits.length, 3)].current?.focus();
      return;
    }
    updated[index] = digits.slice(-1);
    onChange(updated);
    if (index < 3) refs[index + 1].current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === "Backspace" && !values[index] && index > 0) {
      refs[index - 1].current?.focus();
    }
  };

  return (
    <div>
      <label className="block text-xs font-medium text-ventsafe-foreground/80 mb-2 text-center">
        {label}
      </label>
      <div className="flex gap-2.5 justify-center">
        {values.map((digit, i) => (
          <input
            key={i}
            ref={refs[i]}
            type="password"
            inputMode="numeric"
            value={digit}
            onChange={(e) => handleDigit(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(e, i)}
            className="w-12 h-12 text-center text-xl font-bold bg-ventsafe-foreground/10 border-2 border-ventsafe-border rounded-xl focus:border-ventsafe-navy focus:outline-none text-ventsafe-foreground"
          />
        ))}
      </div>
    </div>
  );
}

export function ForgotPinModal({
  isOpen,
  role,
  mode = "recover",
  defaultPublicKey = "",
  onClose,
  onRecovered,
}: ForgotPinModalProps) {
  const [step, setStep] = useState<"current" | "verify" | "reset">("verify");
  const [storedEncryptedKey, setStoredEncryptedKey] = useState<string | null>(null);
  const [currentPin, setCurrentPin] = useState(["", "", "", ""]);
  const [unlockingCurrent, setUnlockingCurrent] = useState(false);

  const [publicKey, setPublicKey] = useState(defaultPublicKey);
  const [privateKey, setPrivateKey] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [newPin, setNewPin] = useState(["", "", "", ""]);
  const [confirmPin, setConfirmPin] = useState(["", "", "", ""]);
  const [savingPin, setSavingPin] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const stored = getStoredKeysForRole(role);
    const hasLocalEnc = !!stored.encryptedPrivateKey;
    setStoredEncryptedKey(stored.encryptedPrivateKey);
    setStep(mode === "change" && hasLocalEnc ? "current" : "verify");
    setCurrentPin(["", "", "", ""]);
    setPublicKey(defaultPublicKey || stored.publicKey || "");
    setPrivateKey("");
    setNewPin(["", "", "", ""]);
    setConfirmPin(["", "", "", ""]);
    setError(null);
  }, [isOpen, mode, role, defaultPublicKey]);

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

  const handleVerifyCurrentPin = async (e: React.FormEvent) => {
    e.preventDefault();
    const pinStr = currentPin.join("");
    if (pinStr.length < 4) {
      setError("Enter your current 4-digit PIN.");
      return;
    }
    if (!storedEncryptedKey) {
      setStep("verify");
      return;
    }

    setUnlockingCurrent(true);
    setError(null);
    try {
      const decryptedPriv = await decryptPrivateKey(storedEncryptedKey, pinStr);
      setPrivateKey(decryptedPriv);
      setStep("reset");
    } catch {
      setError("Current PIN is incorrect. Try again or recover using your key pair.");
    } finally {
      setUnlockingCurrent(false);
    }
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
      saveEncryptedIdentityForRole(role, trimmedPub, encrypted);
      onRecovered(trimmedPub, encrypted);
    } catch {
      setError("Could not encrypt your key with the new PIN.");
    } finally {
      setSavingPin(false);
    }
  };

  const heading =
    step === "current"
      ? "Change Your 4-Digit PIN"
      : step === "verify"
        ? "Recover & Reset PIN"
        : "Set Your New 4-Digit PIN";

  const subheading =
    step === "current"
      ? "Enter your current PIN to unlock and re-encrypt your local key."
      : step === "verify"
        ? "Verify your saved key pair to set a new PIN on this device."
        : "Your identity is verified. Choose a new PIN for this device.";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs px-4">
      <div className="w-full max-w-md bg-ventsafe-card border border-ventsafe-border rounded-ventsafe-lg shadow-xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-full bg-ventsafe-muted flex items-center justify-center shrink-0">
              {step === "current" ? (
                <Lock size={18} className="text-ventsafe-navy" />
              ) : step === "verify" ? (
                <KeyRound size={18} className="text-ventsafe-navy" />
              ) : (
                <ShieldCheck size={18} className="text-ventsafe-navy" />
              )}
            </div>
            <div>
              <h2 className="text-base font-bold text-ventsafe-foreground">{heading}</h2>
              <p className="text-xs text-ventsafe-foreground/60">{subheading}</p>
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

        {step === "current" && (
          <form onSubmit={(e) => void handleVerifyCurrentPin(e)} className="space-y-4">
            <PinInputRow
              label="Current 4-Digit PIN"
              values={currentPin}
              onChange={setCurrentPin}
            />

            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  setStep("verify");
                  setError(null);
                }}
                className="text-xs text-ventsafe-navy hover:underline font-medium"
              >
                Forgot current PIN? Recover using key pair
              </button>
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
                disabled={unlockingCurrent || currentPin.some((d) => !d)}
                className="px-4 py-2 text-xs font-medium rounded-ventsafe-sm bg-ventsafe-navy text-white hover:opacity-90 disabled:opacity-40"
              >
                {unlockingCurrent ? "Verifying..." : "Continue"}
              </button>
            </div>
          </form>
        )}

        {step === "verify" && (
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
              {mode === "change" && storedEncryptedKey ? (
                <button
                  type="button"
                  onClick={() => {
                    setStep("current");
                    setError(null);
                  }}
                  className="px-4 py-2 text-xs rounded-ventsafe-sm border border-ventsafe-border text-ventsafe-foreground hover:bg-ventsafe-muted"
                >
                  Use Current PIN
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs rounded-ventsafe-sm border border-ventsafe-border text-ventsafe-foreground hover:bg-ventsafe-muted"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={verifying || !publicKey.trim() || !privateKey.trim()}
                className="px-4 py-2 text-xs font-medium rounded-ventsafe-sm bg-ventsafe-navy text-white hover:opacity-90 disabled:opacity-40"
              >
                {verifying ? "Verifying keys..." : "Verify Key Pair"}
              </button>
            </div>
          </form>
        )}

        {step === "reset" && (
          <form onSubmit={(e) => void handleSaveNewPin(e)} className="space-y-4">
            <PinInputRow
              label="New 4-Digit PIN"
              values={newPin}
              onChange={setNewPin}
            />
            <PinInputRow
              label="Confirm New PIN"
              values={confirmPin}
              onChange={setConfirmPin}
            />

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
                  setStep(mode === "change" && storedEncryptedKey ? "current" : "verify");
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
