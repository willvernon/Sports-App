"use client";

import { useState, useEffect } from "react";
import { Check, Search } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getProvider } from "@/lib/data";
import type { Team, League } from "@/lib/types";
import { cn } from "@/lib/utils";

const LEAGUE_FILTERS: { value: League | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "NFL", label: "NFL" },
  { value: "NBA", label: "NBA" },
  { value: "CFB", label: "CFB" },
  { value: "CBB", label: "CBB" },
];

interface FavoriteTeamsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedTeamIds: string[];
  onSave: (teamIds: string[]) => Promise<void>;
}

export function FavoriteTeamsSheet({
  open,
  onOpenChange,
  selectedTeamIds,
  onSave,
}: FavoriteTeamsSheetProps) {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>(selectedTeamIds);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLeague, setSelectedLeague] = useState<League | "all">("all");

  useEffect(() => {
    if (!open) return;
    setSelectedIds(selectedTeamIds);
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const data = await getProvider().getTeams();
        if (!cancelled) setTeams(data);
      } catch (error) {
        console.error("Failed to fetch teams:", error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, selectedTeamIds]);

  const handleToggleTeam = (teamId: string) => {
    setSelectedIds((prev) =>
      prev.includes(teamId)
        ? prev.filter((id) => id !== teamId)
        : [...prev, teamId]
    );
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      await onSave(selectedIds);
      onOpenChange(false);
    } catch (error) {
      console.error("Failed to save favorite teams:", error);
    } finally {
      setSaving(false);
    }
  };

  const filteredTeams = teams.filter((team) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      team.display_name.toLowerCase().includes(q) ||
      team.name.toLowerCase().includes(q) ||
      team.abbreviation.toLowerCase().includes(q);
    const matchesLeague =
      selectedLeague === "all" || team.league === selectedLeague;
    return matchesSearch && matchesLeague;
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-md overflow-hidden p-0">
        <DialogHeader className="border-b border-white/10 px-4 py-3">
          <DialogTitle>Favorite Teams</DialogTitle>
        </DialogHeader>

        <div className="space-y-3 px-4 pt-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search teams"
              className="pl-9"
            />
          </div>
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {LEAGUE_FILTERS.map((league) => (
              <button
                key={league.value}
                type="button"
                onClick={() => setSelectedLeague(league.value)}
                className={cn(
                  "min-h-[36px] shrink-0 rounded-full px-3 py-1.5 text-xs font-medium",
                  selectedLeague === league.value
                    ? "bg-white/15 text-foreground"
                    : "bg-white/5 text-muted-foreground"
                )}
              >
                {league.label}
              </button>
            ))}
          </div>
        </div>

        <div className="max-h-[45vh] overflow-y-auto px-2 py-2">
          {loading ? (
            <div className="p-6 text-center text-sm text-muted-foreground">
              Loading…
            </div>
          ) : filteredTeams.length === 0 ? (
            <div className="p-6 text-center text-sm text-muted-foreground">
              No teams found
            </div>
          ) : (
            filteredTeams.map((team) => {
              const selected = selectedIds.includes(team.id);
              return (
                <button
                  key={team.id}
                  type="button"
                  onClick={() => handleToggleTeam(team.id)}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left hover:bg-white/5"
                >
                  <div className="flex-1">
                    <div className="text-sm font-medium">
                      {team.display_name}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {team.league} · {team.abbreviation}
                    </div>
                  </div>
                  <div
                    className={cn(
                      "flex h-6 w-6 items-center justify-center rounded-full border",
                      selected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-white/20"
                    )}
                  >
                    {selected && <Check className="h-3.5 w-3.5" />}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="border-t border-white/10 p-4">
          <Button
            className="min-h-[44px] w-full"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? "Saving…" : `Save (${selectedIds.length})`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
