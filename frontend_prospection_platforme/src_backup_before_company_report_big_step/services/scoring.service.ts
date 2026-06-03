import { apiClient } from "../api/apiClient";

import type {
  ActivateScoringVersionResponse,
  DuplicateScoringConfigPayload,
  DuplicateScoringConfigResponse,
  SaveScoringVersionPayload,
  SaveScoringVersionResponse,
  ScoringConfigResponse,
  ScoringPreviewRequest,
  ScoringPreviewResponse,
  ScoringSummary,
  ScoringVersionsResponse,
} from "../types/Scoring";

export const scoringService = {
  async getSummary(): Promise<ScoringSummary> {
    return apiClient.get<ScoringSummary>("/scoring/summary");
  },

  async getActiveConfig(): Promise<ScoringConfigResponse> {
    return apiClient.get<ScoringConfigResponse>("/scoring/config");
  },

  async getActiveAlias(): Promise<ScoringConfigResponse> {
    return apiClient.get<ScoringConfigResponse>("/scoring/active");
  },

  async getVersions(): Promise<ScoringVersionsResponse> {
    return apiClient.get<ScoringVersionsResponse>("/scoring/versions");
  },

  async getVersion(version: number): Promise<ScoringConfigResponse> {
    return apiClient.get<ScoringConfigResponse>(`/scoring/config/version/${version}`);
  },

  async duplicateActive(
    payload: DuplicateScoringConfigPayload = { activate: false }
  ): Promise<DuplicateScoringConfigResponse> {
    return apiClient.post<DuplicateScoringConfigResponse>(
      "/scoring/config/duplicate-active",
      payload
    );
  },

  async saveVersion(
    payload: SaveScoringVersionPayload
  ): Promise<SaveScoringVersionResponse> {
    return apiClient.post<SaveScoringVersionResponse>(
      "/scoring/config/save-version",
      payload
    );
  },

  async activateVersion(version: number): Promise<ActivateScoringVersionResponse> {
    return apiClient.post<ActivateScoringVersionResponse>(
      `/scoring/config/activate/${version}`,
      {}
    );
  },

  async preview(payload: ScoringPreviewRequest): Promise<ScoringPreviewResponse> {
    return apiClient.post<ScoringPreviewResponse>("/scoring/preview", payload);
  },
};
