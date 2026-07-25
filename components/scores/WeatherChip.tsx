import {
  Building2,
  Cloud,
  CloudFog,
  CloudRain,
  CloudSun,
  Snowflake,
  Sun,
  Wind,
  type LucideIcon,
} from "lucide-react";
import type { GameWeather } from "@/lib/types";

const ICONS: Record<GameWeather["icon"], LucideIcon> = {
  clear: Sun,
  partly_cloudy: CloudSun,
  cloudy: Cloud,
  rain: CloudRain,
  snow: Snowflake,
  wind: Wind,
  fog: CloudFog,
  indoor: Building2,
};

/**
 * Conditions at kickoff, compressed to a glance.
 *
 * Indoor venues say "Indoor" rather than showing a temperature — the number
 * would be technically true and completely useless for a dome.
 *
 * Wind only appears when it's strong enough to matter (15+ mph is roughly where
 * it starts affecting the kicking and passing game), which keeps the row quiet
 * on ordinary days.
 */
export function WeatherChip({
  weather,
  className,
}: {
  weather: GameWeather;
  className?: string;
}) {
  const Icon = ICONS[weather.is_indoor ? "indoor" : weather.icon] ?? Cloud;

  if (weather.is_indoor) {
    return (
      <span className={className} title="Indoor venue">
        <Icon className="mr-1 inline-block h-3.5 w-3.5 align-[-2px]" />
        Indoor
      </span>
    );
  }

  const showWind =
    typeof weather.wind_mph === "number" && weather.wind_mph >= 15;

  return (
    <span
      className={className}
      title={`${weather.condition}, ${Math.round(weather.temperature_f)}°F${
        typeof weather.wind_mph === "number"
          ? `, wind ${Math.round(weather.wind_mph)} mph`
          : ""
      }`}
    >
      <Icon className="mr-1 inline-block h-3.5 w-3.5 align-[-2px]" />
      <span className="tabular-nums">{Math.round(weather.temperature_f)}°</span>
      {showWind && (
        <span className="ml-1 tabular-nums">
          {Math.round(weather.wind_mph!)}mph
        </span>
      )}
    </span>
  );
}
