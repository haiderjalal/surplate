"use client";

import { useEffect, useState, useTransition } from "react";
import { savePushSubscriptionAction, removePushSubscriptionAction } from "@/actions/push";
import { CITIES } from "@/lib/config";

type Status = "checking" | "unsupported" | "denied" | "off" | "on";

function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/** Opt-in for "new surplus in your city" alerts. Nothing is sent until the user clicks. */
export function PushToggle() {
  const [status, setStatus] = useState<Status>("checking");
  const [city, setCity] = useState<string>(CITIES[0]);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

  useEffect(() => {
    (async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !publicKey) {
        setStatus("unsupported");
        return;
      }
      if (Notification.permission === "denied") {
        setStatus("denied");
        return;
      }
      const reg = await navigator.serviceWorker.getRegistration("/sw.js");
      const sub = await reg?.pushManager.getSubscription();
      setStatus(sub ? "on" : "off");
    })();
  }, [publicKey]);

  async function enable() {
    setMessage(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus(permission === "denied" ? "denied" : "off");
        return;
      }
      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey!),
      });
      const json = sub.toJSON();
      startTransition(async () => {
        const result = await savePushSubscriptionAction({
          endpoint: json.endpoint,
          keys: json.keys,
          city: city === "All cities" ? null : city,
        });
        if (result.ok) {
          setStatus("on");
          setMessage(`You'll hear about drops in ${city === "All cities" ? "every city" : city}.`);
        } else {
          setMessage(result.error);
        }
      });
    } catch {
      setMessage("Alerts could not be enabled on this browser.");
    }
  }

  async function disable() {
    const reg = await navigator.serviceWorker.getRegistration("/sw.js");
    const sub = await reg?.pushManager.getSubscription();
    if (sub) {
      const endpoint = sub.endpoint;
      await sub.unsubscribe();
      await removePushSubscriptionAction(endpoint);
    }
    setStatus("off");
    setMessage("Alerts are off.");
  }

  return (
    <div className="card p-6">
      <div className="flex items-start gap-4">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-saffron/30 text-2xl" aria-hidden="true">🔔</span>
        <div className="flex-1">
          <h2 className="text-lg font-bold">Drop alerts</h2>
          <p className="mt-1 text-sm text-muted">
            Get a notification the moment a restaurant near you adds surplus.
          </p>

          {status === "unsupported" && (
            <p className="mt-4 text-sm text-muted">Push alerts are not available in this browser.</p>
          )}
          {status === "denied" && (
            <p className="mt-4 text-sm text-ember-deep">Notifications are blocked. Enable them in your browser settings to get alerts.</p>
          )}
          {(status === "off" || status === "on") && (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <label className="sr-only" htmlFor="alert-city">City</label>
              <select
                id="alert-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="field w-auto py-2.5"
                disabled={pending}
              >
                {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
                <option value="All cities">All cities</option>
              </select>
              {status === "off" ? (
                <button type="button" onClick={enable} disabled={pending} className="btn btn-primary btn-sm">
                  {pending ? "Saving…" : "Turn on alerts"}
                </button>
              ) : (
                <button type="button" onClick={disable} className="btn btn-ghost btn-sm">Turn off</button>
              )}
            </div>
          )}
          {message && <p role="status" className="mt-3 text-sm font-medium text-ink/80">{message}</p>}
        </div>
      </div>
    </div>
  );
}
