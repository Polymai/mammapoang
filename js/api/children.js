import { appDb, requireData } from "../supabaseClient.js";

const DEFAULT_COLOR = "#ef6f7e";

function toInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function normalizeChild(row) {
  return {
    color: row.color || DEFAULT_COLOR,
    createdAt: row.created_at || null,
    id: row.id,
    isActive: row.is_active !== false,
    name: row.name,
    targetPoints: row.target_points || 20,
    workspaceId: row.workspace_id,
  };
}

export async function listChildren(workspaceId) {
  if (!workspaceId) {
    return [];
  }

  const data = await requireData(
    await appDb
      .from("children")
      .select("id,workspace_id,name,color,target_points,is_active,created_at")
      .eq("workspace_id", workspaceId)
      .order("is_active", { ascending: false })
      .order("created_at", { ascending: true })
  );
  return (data || []).map(normalizeChild);
}

export async function addChild({ workspaceId, name, targetPoints, color }) {
  const cleanName = String(name || "").trim();
  if (cleanName.length < 2) {
    throw new Error("Barnets namn behöver minst två tecken.");
  }

  const data = await requireData(
    await appDb
      .rpc("add_child", {
        p_color: color || DEFAULT_COLOR,
        p_name: cleanName,
        p_target_points: Math.max(1, toInt(targetPoints, 20)),
        p_workspace_id: workspaceId,
      })
      .single()
  );
  return normalizeChild(data);
}

export async function updateChild(childId, updates) {
  const cleanName = String(updates.name || "").trim();
  if (cleanName.length < 2) {
    throw new Error("Barnets namn behöver minst två tecken.");
  }

  const data = await requireData(
    await appDb
      .rpc("update_child", {
        p_child_id: childId,
        p_is_active: Boolean(updates.isActive),
        p_name: cleanName,
        p_target_points: Math.max(1, toInt(updates.targetPoints, 20)),
      })
      .single()
  );
  return normalizeChild(data);
}
