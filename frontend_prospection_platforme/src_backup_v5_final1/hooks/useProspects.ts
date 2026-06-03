import * as React from "react";
import type { Prospect } from "../types/Prospect";
import { prospectsService } from "../services/prospects.service";

export default function useProspects(filters?: { stage?: string; search?: string }) {
  const [loading, setLoading] = React.useState(false);
  const [prospects, setProspects] = React.useState<Prospect[]>([]);
  const [error, setError] = React.useState<string | null>(null);

  const refresh = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await prospectsService.list(filters);
      setProspects(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load prospects");
    } finally {
      setLoading(false);
    }
  }, [filters?.stage, filters?.search]);

  React.useEffect(() => { refresh(); }, [refresh]);

  return { prospects, loading, error, refresh };
}
