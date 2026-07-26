"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useSwipe } from "@/lib/hooks/useSwipe";
import { useQuery } from "@tanstack/react-query";
import { useProfile } from "@/lib/hooks/useProfile";
import { getLocalDate, addDays, parseLocalDate } from "@/lib/utils/date";
import type { League, NFLDateMetadata, DateTeamInfo } from "@/lib/types";
import { getWeekLabel } from "@/lib/nfl/gameTypes";
import { NFLBadge } from "./NFLBadge";
import { FavoriteTeamBadge } from "./FavoriteTeamBadge";

interface DateCarouselProps {
  selectedDate: string;
  onDateChange: (date: string) => void;
  league: League;
}

export function DateCarousel({
  selectedDate,
  onDateChange,
  league,
}: DateCarouselProps) {
  const { profile } = useProfile();
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(true);
  const autoSelectedLeagueRef = useRef<League | null>(null);
  const today = getLocalDate(profile?.timezone);
  const isToday = selectedDate === today;

  // Navigate back to today (or closest available date)
  const goToToday = () => {
    if (dates.length === 0) return;
    const targetDate = dates.includes(today)
      ? today
      : findClosestDate(dates, today);
    autoSelectedLeagueRef.current = league;
    onDateChange(targetDate);
  };

  // Fetch available dates for the league
  const { data: datesData, isLoading } = useQuery({
    queryKey: ["game-dates", league, profile?.timezone],
    queryFn: async () => {
      const params = new URLSearchParams({ league });
      if (profile?.timezone) {
        params.set("timezone", profile.timezone);
      }

      const response = await fetch(`/api/games/dates?${params}`);
      if (!response.ok) throw new Error("Failed to fetch dates");
      const result = (await response.json()) as {
        dates: string[];
        nflMetadata?: NFLDateMetadata[];
        teamsByDate?: Record<string, DateTeamInfo[]>;
      };

      return result;
    },
    staleTime: 3600000, // 1 hour
  });

  const dates = useMemo(() => datesData?.dates ?? [], [datesData?.dates]);
  const nflMetadata = useMemo(
    () => datesData?.nflMetadata ?? [],
    [datesData?.nflMetadata]
  );
  const teamsByDate = useMemo(
    () => datesData?.teamsByDate ?? {},
    [datesData?.teamsByDate]
  );
  const currentIndex = dates.findIndex((d) => d === selectedDate);

  // Memoized Map for O(1) NFL metadata lookups instead of O(n) find() calls
  const nflMetadataMap = useMemo(
    () => new Map(nflMetadata.map((meta) => [meta.date, meta])),
    [nflMetadata]
  );

  // Helper to get NFL metadata for a date (O(1) lookup)
  const getNFLMetadataForDate = (
    dateStr: string
  ): NFLDateMetadata | undefined => {
    return nflMetadataMap.get(dateStr);
  };

  // Set of favorite team IDs for O(1) lookups
  const favoriteTeamIds = useMemo(
    () => new Set(profile?.favorite_teams || []),
    [profile?.favorite_teams]
  );

  // Get favorite teams playing on a specific date
  const getFavoriteTeamsForDate = (dateStr: string): DateTeamInfo[] => {
    const teamsOnDate = teamsByDate[dateStr];
    if (!teamsOnDate || favoriteTeamIds.size === 0) return [];
    return teamsOnDate.filter((team) => favoriteTeamIds.has(team.id));
  };

  const findClosestDate = (dateList: string[], targetDate: string) => {
    const target = parseLocalDate(targetDate);
    return dateList.reduce((closest, date) => {
      const currentDiff = Math.abs(
        parseLocalDate(date).getTime() - target.getTime()
      );
      const closestDiff = Math.abs(
        parseLocalDate(closest).getTime() - target.getTime()
      );
      return currentDiff < closestDiff ? date : closest;
    });
  };

  // Auto-select today (or closest available) on initial load per league
  useEffect(() => {
    if (dates.length === 0 || autoSelectedLeagueRef.current === league) {
      return;
    }

    const targetDate = dates.includes(today)
      ? today
      : findClosestDate(dates, today);

    autoSelectedLeagueRef.current = league;

    if (targetDate !== selectedDate) {
      onDateChange(targetDate);
    }
  }, [dates, league, selectedDate, today, onDateChange]);

  // Swipe gesture support
  const swipeRef = useSwipe<HTMLDivElement>(
    {
      onSwipeLeft: () => {
        if (currentIndex < dates.length - 1) {
          autoSelectedLeagueRef.current = league;
          onDateChange(dates[currentIndex + 1]);
        }
      },
      onSwipeRight: () => {
        if (currentIndex > 0) {
          autoSelectedLeagueRef.current = league;
          onDateChange(dates[currentIndex - 1]);
        }
      },
    },
    { threshold: 50 }
  );

  useEffect(() => {
    const container = swipeRef.current;
    if (!container) return;

    const checkScroll = () => {
      setShowLeftArrow(container.scrollLeft > 10);
      setShowRightArrow(
        container.scrollLeft <
          container.scrollWidth - container.clientWidth - 10
      );
    };

    checkScroll();
    container.addEventListener("scroll", checkScroll, { passive: true });
    return () => container.removeEventListener("scroll", checkScroll);
    // swipeRef is a stable ref object from useSwipe — identity never changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- ref container
  }, [dates, currentIndex]);

  // Auto-scroll selected date to center of viewport
  useEffect(() => {
    const container = swipeRef.current;
    if (!container || currentIndex === -1) return;

    // Account for the spacer element at the beginning (index 0)
    const childIndex = currentIndex + 1;
    if (childIndex >= container.children.length) return;

    const selectedButton = container.children[childIndex] as HTMLElement;
    if (!selectedButton) return;

    const containerRect = container.getBoundingClientRect();
    const buttonRect = selectedButton.getBoundingClientRect();
    const scrollLeft = container.scrollLeft;
    const buttonCenter =
      buttonRect.left - containerRect.left + scrollLeft + buttonRect.width / 2;
    const containerCenter = containerRect.width / 2;

    container.scrollTo({
      left: buttonCenter - containerCenter,
      behavior: "smooth",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- ref container
  }, [currentIndex, dates]);

  const scroll = (direction: "left" | "right") => {
    const container = swipeRef.current;
    if (!container) return;

    const scrollAmount = 200;
    container.scrollBy({
      left: direction === "left" ? -scrollAmount : scrollAmount,
      behavior: "smooth",
    });
  };

  const getAriaLabel = (dateStr: string, nflMeta?: NFLDateMetadata) => {
    const date = new Date(dateStr + "T00:00:00");
    const dayOfWeek = date.toLocaleDateString("en-US", { weekday: "long" });
    const month = date.toLocaleDateString("en-US", { month: "long" });
    const day = date.getDate();

    let label = "";

    if (dateStr === today) {
      label = "Today";
    } else {
      const tomorrow = addDays(today, 1);
      if (dateStr === tomorrow) {
        label = "Tomorrow";
      } else {
        label = `${dayOfWeek}, ${month} ${day}`;
      }
    }

    // Add NFL week information if available
    if (nflMeta) {
      const weekLabel = getWeekLabel(
        nflMeta.seasonType,
        nflMeta.week,
        nflMeta.gameType
      );
      label += `, ${weekLabel}`;
    }

    return label;
  };

  const formatDateLabel = (dateStr: string) => {
    const date = new Date(dateStr + "T00:00:00");
    const dayOfWeek = date.toLocaleDateString("en-US", { weekday: "short" });
    const month = date.toLocaleDateString("en-US", { month: "short" });
    const day = date.getDate();

    // Get NFL metadata if league is NFL
    const nflMeta =
      league === "NFL" ? getNFLMetadataForDate(dateStr) : undefined;
    const weekLabel = nflMeta
      ? getWeekLabel(nflMeta.seasonType, nflMeta.week, nflMeta.gameType)
      : null;

    if (dateStr === today) {
      return (
        <>
          {weekLabel && (
            <div className="text-[9px] font-semibold leading-none text-blue-400">
              {weekLabel}
            </div>
          )}
          <div className="mt-0.5 text-[10px] leading-none">Today</div>
          <div className="mt-1 text-base font-bold leading-none">{day}</div>
        </>
      );
    }

    const tomorrow = addDays(today, 1);
    if (dateStr === tomorrow) {
      return (
        <>
          {weekLabel && (
            <div className="text-[9px] font-semibold leading-none text-blue-400">
              {weekLabel}
            </div>
          )}
          <div className="mt-0.5 text-[10px] leading-none">Tmrw</div>
          <div className="mt-1 text-base font-bold leading-none">{day}</div>
        </>
      );
    }

    return (
      <>
        {weekLabel && (
          <div className="text-[9px] font-semibold leading-none text-blue-400">
            {weekLabel}
          </div>
        )}
        <div className="mt-0.5 text-[10px] leading-none">{dayOfWeek}</div>
        <div className="mt-1 text-base font-bold leading-none">{day}</div>
      </>
    );
  };

  if (isLoading) {
    return (
      <div className="bg-black">
        <div className="container relative px-4 py-3 md:px-6">
          <div className="flex gap-2 overflow-hidden">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="h-16 w-16 shrink-0 animate-pulse rounded-lg
                  bg-white/5"
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (dates.length === 0) {
    return (
      <div className="bg-black">
        <div className="container relative px-4 py-3 md:px-6">
          <p className="text-center text-sm text-muted-foreground">
            No games available
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-black">
      <div className="container relative px-4 pb-3 pt-2 md:px-6">
        {/* Today button — separate row so it never overlaps badges */}
        {!isToday && dates.length > 0 && (
          <div className="mb-1 flex">
            <button
              onClick={goToToday}
              aria-label="Go to today"
              className="rounded-full border border-primary bg-primary/20 px-3
                py-1 text-xs font-semibold text-white transition-opacity
                duration-200 hover:bg-primary active:scale-95"
            >
              Today
            </button>
          </div>
        )}

        <div className="relative flex items-center">
          {showLeftArrow && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => scroll("left")}
              className="absolute left-0 z-10 mt-6 h-11 w-11 shrink-0
                rounded-full border border-white/10 bg-black/40 shadow-lg
                backdrop-blur-md hover:border-white/20 hover:bg-black/60"
              aria-label="Scroll left to previous dates"
            >
              <ChevronLeft className="h-5 w-5" />
            </Button>
          )}

          <div
            ref={swipeRef}
            className="hide-scrollbar flex touch-pan-x snap-x snap-mandatory
              gap-2 overflow-x-auto pb-4 pt-10"
            style={{
              scrollbarWidth: "none",
              msOverflowStyle: "none",
              scrollPaddingInline: "calc(50% - 32px)", // 32px is half of button width (64px / 2)
            }}
          >
            {/* Left padding spacer to allow first item to center */}
            <div
              className="shrink-0"
              style={{ width: "calc(50vw - 32px - 1rem)" }}
            />

            {dates.map((date) => {
              const isSelected = date === selectedDate;
              const label = formatDateLabel(date);
              const nflMeta =
                league === "NFL" ? getNFLMetadataForDate(date) : undefined;
              const ariaLabel = getAriaLabel(date, nflMeta);
              const favoriteTeamsOnDate = getFavoriteTeamsForDate(date);
              const hasNFLSpecialBadge =
                nflMeta && nflMeta.gameType !== "regular";

              return (
                <button
                  key={date}
                  onClick={() => {
                    autoSelectedLeagueRef.current = league;
                    onDateChange(date);
                  }}
                  aria-label={ariaLabel}
                  aria-current={isSelected ? "date" : undefined}
                  className={cn(
                    `relative flex h-16 w-16 shrink-0 snap-center flex-col
                    items-center justify-center rounded-lg text-xs font-medium
                    transition-all`,
                    isSelected
                      ? "bg-accent text-white"
                      : `border border-white/10 bg-white/5 text-muted-foreground
                        hover:bg-white/10 hover:text-foreground`
                  )}
                >
                  {hasNFLSpecialBadge ? (
                    <div
                      className="absolute -top-7 left-1/2 z-50 -translate-x-1/2"
                    >
                      <NFLBadge
                        gameType={nflMeta.gameType}
                        hasFavoriteTeam={favoriteTeamsOnDate.length > 0}
                      />
                    </div>
                  ) : favoriteTeamsOnDate.length > 0 ? (
                    <div
                      className="absolute -top-8 left-1/2 z-50 -translate-x-1/2"
                    >
                      <FavoriteTeamBadge teams={favoriteTeamsOnDate} />
                    </div>
                  ) : null}
                  {label}
                </button>
              );
            })}

            {/* Right padding spacer to allow last item to center */}
            <div
              className="shrink-0"
              style={{ width: "calc(50vw - 32px - 1rem)" }}
            />
          </div>

          {showRightArrow && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => scroll("right")}
              className="absolute right-0 z-10 mt-6 h-11 w-11 shrink-0
                rounded-full border border-white/10 bg-black/40 shadow-lg
                backdrop-blur-md hover:border-white/20 hover:bg-black/60"
              aria-label="Scroll right to upcoming dates"
            >
              <ChevronRight className="h-5 w-5" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
