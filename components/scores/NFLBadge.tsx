import Image from "next/image";
import { NFLGameType } from "@/lib/types";
import { getBadgePath } from "@/lib/nfl/gameTypes";

interface NFLBadgeProps {
  gameType: NFLGameType;
  hasFavoriteTeam?: boolean;
  className?: string;
}

export function NFLBadge({
  gameType,
  hasFavoriteTeam = false,
  className = "",
}: NFLBadgeProps) {
  const badgePath = getBadgePath(gameType);

  if (!badgePath) {
    return null;
  }

  const labels: Record<NFLGameType, string> = {
    regular: "",
    mnf: "Monday Night Football",
    tnf: "Thursday Night Football",
    wild_card: "Wild Card",
    divisional: "Divisional Round",
    conference: "Conference Championship",
    super_bowl: "Super Bowl",
  };

  // Badge is decorative - the parent date button has aria-label with game type info
  return (
    <div className={`relative ${className}`} title={labels[gameType]}>
      <Image
        src={badgePath}
        alt="" // Decorative - avoids duplicate announcement with parent aria-label
        role="presentation"
        width={32}
        height={32}
        className="object-contain drop-shadow-lg"
      />
      {hasFavoriteTeam && (
        <span
          className="absolute -right-1 -top-1 flex h-3 w-3 items-center
            justify-center text-yellow-400 drop-shadow-md"
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            className="h-3 w-3"
          >
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
          </svg>
        </span>
      )}
    </div>
  );
}
