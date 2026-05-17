import { appDb, requireData } from "../supabaseClient.js";

export const POINT_PRESETS = [1, 3, 5, 10];

function normalizeScore(row) {
  return {
    childId: row.child_id,
    childName: row.child_name,
    eventCount: row.event_count || 0,
    totalPoints: row.total_points || 0,
    updatedAt: row.updated_at || null,
  };
}

export async function getScoreboard(workspaceId) {
  if (!workspaceId) {
    return [];
  }

  const rows = await requireData(
    await appDb.rpc("get_scoreboard", { p_workspace_id: workspaceId })
  );
  return (rows || []).map(normalizeScore);
}

export async function addScoreEvent({ workspaceId, childId, points, reason }) {
  const cleanPoints = Number.parseInt(points, 10);
  if (!Number.isFinite(cleanPoints) || cleanPoints <= 0) {
    throw new Error("Välj pluspoäng först.");
  }

  return requireData(
    await appDb.rpc("add_score_event", {
      p_child_id: childId,
      p_points: cleanPoints,
      p_reason: reason || null,
      p_workspace_id: workspaceId,
    })
  );
}
