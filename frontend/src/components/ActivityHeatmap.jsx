const HOURS_TO_SHOW = [0, 3, 6, 9, 12, 15, 18, 21]; // labeled ticks only, all 24 columns still render

function intensityColor(count, max) {
  if (!max || count === 0) return "rgb(241 245 249)"; // slate-100
  const ratio = count / max;
  // interpolate slate -> indigo
  const r = Math.round(241 - (241 - 99) * ratio);
  const g = Math.round(245 - (245 - 102) * ratio);
  const b = Math.round(249 - (249 - 241) * ratio);
  return `rgb(${r} ${g} ${b})`;
}

/**
 * `cells` is the flat {day, hour, count}[] returned by the backend's
 * hourly_heatmap field — reshaped here into a 7x24 grid.
 */
export default function ActivityHeatmap({ cells }) {
  if (!cells?.length) return <p className="text-sm text-slate-400 mt-4">No activity data yet.</p>;

  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const max = Math.max(...cells.map((c) => c.count), 1);
  const byDay = Object.fromEntries(days.map((d) => [d, cells.filter((c) => c.day === d)]));

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[560px]">
        <div className="flex text-[9px] text-slate-400 mb-1 pl-9">
          {Array.from({ length: 24 }).map((_, h) => (
            <div key={h} className="flex-1 text-center">
              {HOURS_TO_SHOW.includes(h) ? `${h}h` : ""}
            </div>
          ))}
        </div>
        {days.map((day) => (
          <div key={day} className="flex items-center gap-0.5 mb-0.5">
            <span className="w-8 text-[10px] text-slate-400 shrink-0">{day}</span>
            {(byDay[day] || []).sort((a, b) => a.hour - b.hour).map((cell) => (
              <div
                key={cell.hour}
                title={`${day} ${cell.hour}:00 — ${cell.count} session${cell.count === 1 ? "" : "s"}`}
                className="flex-1 aspect-square rounded-[3px]"
                style={{ background: intensityColor(cell.count, max), minWidth: 12 }}
              />
            ))}
          </div>
        ))}
        <div className="flex items-center gap-1.5 mt-2 text-[10px] text-slate-400">
          <span>Less</span>
          {[0, 0.25, 0.5, 0.75, 1].map((r) => (
            <div key={r} className="w-3 h-3 rounded-[2px]" style={{ background: intensityColor(r * max, max) }} />
          ))}
          <span>More</span>
        </div>
      </div>
    </div>
  );
}
