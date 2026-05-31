"use client";

import { useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { cn, formatCurrency } from "@/lib/utils";
import { moveDealToStageAction } from "@/app/actions/deals";

interface Stage {
  id: string;
  name: string;
  position: number;
  win_probability: number | null;
  color: string | null;
}

interface Deal {
  id: string;
  title: string;
  value: number | null;
  currency: string | null;
  status: string;
  stage_id: string | null;
  expected_close_date: string | null;
}

interface Props {
  stages: Stage[];
  deals: Deal[];
}

export function PipelineBoard({ stages, deals }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [optimisticDeals, applyOptimistic] = useOptimistic(
    deals,
    (current, action: { dealId: string; stageId: string }) =>
      current.map((d) =>
        d.id === action.dealId ? { ...d, stage_id: action.stageId } : d
      )
  );

  const [dragId, setDragId] = useState<string | null>(null);
  const [hoverStage, setHoverStage] = useState<string | null>(null);

  function onDragStart(dealId: string) {
    setDragId(dealId);
    setError(null);
  }
  function onDragEnd() {
    setDragId(null);
    setHoverStage(null);
  }
  function onDrop(stageId: string) {
    if (!dragId) return;
    const deal = optimisticDeals.find((d) => d.id === dragId);
    setHoverStage(null);
    setDragId(null);
    if (!deal || deal.stage_id === stageId) return;

    startTransition(async () => {
      applyOptimistic({ dealId: deal.id, stageId });
      const res = await moveDealToStageAction({
        deal_id: deal.id,
        stage_id: stageId,
      });
      if (res?.error) {
        setError(res.error);
        router.refresh();
      } else {
        router.refresh();
      }
    });
  }

  const byStage = new Map<string, Deal[]>();
  stages.forEach((s) => byStage.set(s.id, []));
  optimisticDeals.forEach((d) => {
    if (d.stage_id && byStage.has(d.stage_id)) {
      byStage.get(d.stage_id)!.push(d);
    }
  });

  return (
    <div className="space-y-3">
      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      ) : null}
      <div className="overflow-x-auto pb-2">
        <div className="flex min-w-max gap-4">
          {stages.map((stage) => {
            const stageDeals = byStage.get(stage.id) ?? [];
            const stageValue = stageDeals.reduce(
              (s, d) => s + Number(d.value ?? 0),
              0
            );
            const isHover = hoverStage === stage.id;
            return (
              <div
                key={stage.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (hoverStage !== stage.id) setHoverStage(stage.id);
                }}
                onDragLeave={() => {
                  if (hoverStage === stage.id) setHoverStage(null);
                }}
                onDrop={() => onDrop(stage.id)}
                className={cn(
                  "w-72 shrink-0 rounded-2xl border bg-brand-surface transition-colors",
                  isHover
                    ? "border-brand-violet ring-2 ring-brand-violet/30"
                    : "border-brand-border"
                )}
              >
                <div className="flex items-center justify-between border-b border-brand-border px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ background: stage.color ?? "#94A3B8" }}
                    />
                    <span className="text-sm font-semibold text-brand-deep">
                      {stage.name}
                    </span>
                  </div>
                  <span className="text-xs text-brand-muted">
                    {stageDeals.length}
                  </span>
                </div>
                <div className="border-b border-brand-border bg-brand-subtle px-4 py-2 text-xs text-brand-muted">
                  {formatCurrency(stageValue)} · {stage.win_probability ?? 0}%
                </div>
                <div className="space-y-2 p-3">
                  {stageDeals.length === 0 ? (
                    <div
                      className={cn(
                        "rounded-lg border border-dashed p-3 text-center text-xs",
                        isHover
                          ? "border-brand-violet text-brand-violet"
                          : "border-brand-border text-brand-muted"
                      )}
                    >
                      Drop deals here
                    </div>
                  ) : (
                    stageDeals.map((deal) => (
                      <div
                        key={deal.id}
                        draggable
                        onDragStart={() => onDragStart(deal.id)}
                        onDragEnd={onDragEnd}
                        className={cn(
                          "cursor-grab rounded-lg border border-brand-border bg-brand-surface p-3 text-sm shadow-card transition active:cursor-grabbing",
                          dragId === deal.id && "opacity-50"
                        )}
                      >
                        <div className="font-medium text-brand-deep">
                          {deal.title}
                        </div>
                        <div className="mt-1 flex items-center justify-between text-xs text-brand-muted">
                          <span>
                            {formatCurrency(
                              Number(deal.value ?? 0),
                              deal.currency ?? "USD"
                            )}
                          </span>
                          {deal.expected_close_date ? (
                            <span>
                              Close{" "}
                              {new Date(
                                deal.expected_close_date
                              ).toLocaleDateString()}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <p className="text-xs text-brand-muted">
        {pending
          ? "Saving stage change…"
          : "Drag a deal between columns to update its stage."}
      </p>
    </div>
  );
}
