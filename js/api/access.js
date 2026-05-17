import { normalizeCode } from "../config.js";
import { appDb, requireData } from "../supabaseClient.js";

function normalizePublicRows(code, rows) {
  const first = rows?.[0] || {};
  return {
    code,
    workspaceId: first.workspace_id || null,
    workspaceName: first.workspace_name || "",
    rows: (rows || [])
      .filter((row) => row.child_id)
      .map((row) => ({
        childId: row.child_id,
        childName: row.child_name,
        eventCount: row.event_count || 0,
        totalPoints: row.total_points || 0,
        updatedAt: row.updated_at || null,
      }))
      .sort((a, b) => b.totalPoints - a.totalPoints),
  };
}

export async function joinFamilyByCode(code) {
  const cleanCode = normalizeCode(code);
  if (!cleanCode) {
    throw new Error("Skriv in familjekoden först.");
  }

  const data = await requireData(
    await appDb.rpc("join_workspace_by_code", { p_code: cleanCode }).single()
  );
  return data;
}

export async function getPublicScoreboardByCode(code) {
  const cleanCode = normalizeCode(code);
  if (!cleanCode) {
    throw new Error("Skriv in en kod för poängtavlan.");
  }

  const rows = await requireData(
    await appDb.rpc("get_public_scoreboard_by_code", { p_code: cleanCode })
  );
  return normalizePublicRows(cleanCode, rows || []);
}
