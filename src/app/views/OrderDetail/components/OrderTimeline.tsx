import type { OrderTimelineEvent } from '../../../shared/api/orders/types';
import { formatDateTime } from '../../../shared/lib/format-date-time/format-date-time';
import { ORDER_DETAIL_COPY } from '../constants';
import { buildTimelineModel } from '../lib/timeline-model/timeline-model';

type OrderTimelineProps = {
  timeline: OrderTimelineEvent[];
};

export function OrderTimeline({ timeline }: OrderTimelineProps) {
  const milestones = buildTimelineModel(timeline);

  return (
    <section
      aria-label={ORDER_DETAIL_COPY.timelineTitle}
      className="flex min-w-0 flex-col gap-3 rounded-2xl border-2 border-border bg-card p-4 text-card-foreground"
    >
      <h2 className="font-display text-lg font-bold break-words">
        {ORDER_DETAIL_COPY.timelineTitle}
      </h2>
      <ol role="list" className="flex min-w-0 flex-col gap-2">
        {milestones.map((milestone) => (
          <li
            key={milestone.status}
            data-reached={milestone.reached}
            className={`flex min-w-0 items-start gap-3 ${
              milestone.reached ? 'text-card-foreground' : 'opacity-50 text-card-muted-foreground'
            }`}
          >
            <span
              aria-hidden="true"
              className={`mt-1.5 size-2.5 shrink-0 rounded-full ${
                milestone.reached ? 'bg-primary' : 'bg-separator/60'
              }`}
            />
            <div className="flex min-w-0 flex-col gap-0.5">
              <p className="min-w-0 break-words text-sm font-bold">{milestone.label}</p>
              {milestone.reached && milestone.occurredAt !== null ? (
                <p className="min-w-0 break-words text-xs font-semibold">
                  {formatDateTime(milestone.occurredAt)}
                  {milestone.actorLabel !== null ? (
                    <> · {ORDER_DETAIL_COPY.actorPrefix}: {milestone.actorLabel}</>
                  ) : null}
                </p>
              ) : (
                <p className="min-w-0 break-words text-xs font-semibold">
                  {ORDER_DETAIL_COPY.pendingMilestone}
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
