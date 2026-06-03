import * as React from "react";
import type { Prospect } from "../types/Prospect";
import { prospectsService } from "../services/prospects.service";

type ProspectFilters = {
  stage?: string;
  search?: string;
};

export default function useProspects(filters: ProspectFilters = {}) {
  const [loading, setLoading] = React.useState(false);
  const [prospects, setProspects] = React.useState<Prospect[]>([]);
  const [error, setError] = React.useState<string | null>(null);

  const refresh = React.useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await prospectsService.list({
        stage: filters.stage ?? "ALL",
        search: filters.search ?? "",
      });

      setProspects(Array.isArray(data) ? data : []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load prospects");
      setProspects([]);
    } finally {
      setLoading(false);
    }
  }, [filters.stage, filters.search]);

  React.useEffect(() => {
    refresh();
  }, [refresh]);

  return {
    prospects,
    loading,
    error,
    refresh,
  };
}
