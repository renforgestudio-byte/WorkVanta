"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2, MessageSquarePlus } from "lucide-react";
import { createThread } from "@/app/actions/messaging";
import { Drawer } from "@/components/ui/drawer";

const CHANNELS = [
  { value: "internal", label: "Internal note thread" },
  { value: "email", label: "Email" },
  { value: "facebook_messenger", label: "Meta Messenger" },
  { value: "whatsapp", label: "WhatsApp" },
] as const;

export function NewMessageDrawer() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(formData: FormData) {
    setError(null);
    setSuccess(null);
    startTransition(async () => {
      const res = await createThread(formData);
      if (res?.ok && res.id) {
        setSuccess("Thread created. Opening conversation...");
        router.push(`/app/messages/${res.id}`);
        return;
      }
      setError(res?.error ?? "Could not create the thread.");
    });
  }

  return (
    <Drawer
      match="message"
      title="New message"
      description="Create an internal thread or queue an outbound message for a configured channel."
      width="md"
    >
      <form action={submit} className="space-y-4">
        <div>
          <label
            htmlFor="subject"
            className="text-sm font-medium text-brand-deep"
          >
            Subject
          </label>
          <input
            id="subject"
            name="subject"
            className="input mt-1"
            maxLength={200}
            required
          />
        </div>

        <div>
          <label
            htmlFor="channel_type"
            className="text-sm font-medium text-brand-deep"
          >
            Channel
          </label>
          <select id="channel_type" name="channel_type" className="input mt-1">
            {CHANNELS.map((channel) => (
              <option key={channel.value} value={channel.value}>
                {channel.label}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-brand-muted">
            External channels are saved as queued until the provider is truly
            connected.
          </p>
        </div>

        <div>
          <label
            htmlFor="first_message"
            className="text-sm font-medium text-brand-deep"
          >
            First message
          </label>
          <textarea
            id="first_message"
            name="first_message"
            className="input mt-1 min-h-32 resize-y"
            maxLength={8000}
          />
        </div>

        {error ? (
          <p
            className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
            aria-live="polite"
          >
            {error}
          </p>
        ) : null}
        {success ? (
          <p
            className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700"
            aria-live="polite"
          >
            {success}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={pending}
          className="btn-primary w-full"
        >
          {pending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <MessageSquarePlus className="h-4 w-4" />
          )}
          Create thread
        </button>
      </form>
    </Drawer>
  );
}
