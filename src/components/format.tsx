import { media, plays, type Medium, type Play } from "@/config/games";

const playIcon: Record<Play, string> = { rundbord: "⇄", "1v1": "⚔", alle: "◎", lag: "⚑", tur: "↻" };
const mediumIcon: Record<Medium, string> = { app: "📱", papir: "✎", bord: "🎲", muntlig: "💬" };

/** Play format + medium as two pills. Renders nothing when both are unset. */
export function FormatPills({ play, medium, large }: { play?: string | null; medium?: string | null; large?: boolean }) {
  const p = play && play in plays ? (play as Play) : null;
  const m = medium && medium in media ? (medium as Medium) : null;
  if (!p && !m) return null;
  const size = large ? "px-4 py-1.5 text-base" : "";
  return (
    <span className="inline-flex flex-wrap gap-1.5">
      {p && (
        <span className={`pill bg-burgunder text-krem ${size}`}>
          <span aria-hidden>{playIcon[p]}</span> {plays[p]}
        </span>
      )}
      {m && (
        <span className={`pill bg-lilla text-krem ${size}`}>
          <span aria-hidden>{mediumIcon[m]}</span> {media[m]}
        </span>
      )}
    </span>
  );
}

/** Select fields for admin forms. */
export function FormatSelects({ play, medium }: { play?: string | null; medium?: string | null }) {
  return (
    <>
      <label>
        <span className="label">Spillform</span>
        <select name="play" defaultValue={play ?? ""} className="input">
          <option value="">–</option>
          {Object.entries(plays).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span className="label">Medium</span>
        <select name="medium" defaultValue={medium ?? ""} className="input">
          <option value="">–</option>
          {Object.entries(media).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}
