"use client";

import { useState, useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  removeMemberAction,
  updateMemberRoleAction,
} from "@/app/actions/admin";

interface Props {
  member: {
    id: string;
    role: string;
    profile: {
      id: string;
      email: string;
      full_name: string | null;
      avatar_url: string | null;
    };
  };
  canManage: boolean;
}

const ROLES = ["admin", "manager", "member", "viewer"] as const;

export function MemberRow({ member, canManage }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const isOwner = member.role === "owner";
  const disabled = !canManage || isOwner || pending;

  function changeRole(role: (typeof ROLES)[number]) {
    setError(null);
    startTransition(async () => {
      const res = await updateMemberRoleAction({
        member_id: member.id,
        role,
      });
      if (res?.error) setError(res.error);
    });
  }

  function remove() {
    if (!confirm(`Remove ${member.profile.email} from this workspace?`)) return;
    setError(null);
    startTransition(async () => {
      const res = await removeMemberAction(member.id);
      if (res?.error) setError(res.error);
    });
  }

  return (
    <li className="space-y-1 py-3 text-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Avatar
            name={member.profile.full_name ?? member.profile.email}
            src={member.profile.avatar_url}
            size="sm"
          />
          <div>
            <div className="font-medium text-brand-deep">
              {member.profile.full_name ?? member.profile.email}
            </div>
            <div className="text-xs text-brand-muted">
              {member.profile.email}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isOwner ? (
            <Badge tone="violet">Owner</Badge>
          ) : canManage ? (
            <select
              className="input h-8 px-2 py-0 text-xs"
              defaultValue={member.role}
              disabled={disabled}
              onChange={(e) =>
                changeRole(e.currentTarget.value as (typeof ROLES)[number])
              }
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          ) : (
            <Badge tone="slate">{member.role}</Badge>
          )}

          {canManage && !isOwner ? (
            <button
              type="button"
              onClick={remove}
              disabled={pending}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-brand-border text-red-600 hover:bg-red-50 disabled:opacity-50"
              aria-label="Remove member"
              title="Remove member"
            >
              {pending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
            </button>
          ) : null}
        </div>
      </div>
      {error ? (
        <p className="rounded-md bg-red-50 px-3 py-1.5 text-xs text-red-700">
          {error}
        </p>
      ) : null}
    </li>
  );
}
