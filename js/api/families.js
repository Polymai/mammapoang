import { appDb, requireData } from "../supabaseClient.js";

function normalizeFamily(row) {
  return {
    code: row.code || "",
    createdAt: row.created_at || null,
    id: row.id,
    name: row.name,
    role: row.role || "member",
  };
}

export async function listFamilies(userId) {
  if (!userId) {
    return [];
  }

  const data = await requireData(await appDb.rpc("list_my_workspaces"));
  return (data || []).map(normalizeFamily);
}

export async function createFamily(name) {
  const cleanName = String(name || "").trim();
  if (cleanName.length < 2) {
    throw new Error("Ge familjen ett namn med minst två tecken.");
  }

  const data = await requireData(
    await appDb.rpc("create_workspace", { p_name: cleanName }).single()
  );
  return normalizeFamily(data);
}

export async function updateFamily(id, updates) {
  const name = String(updates.name || "").trim();
  if (name.length < 2) {
    throw new Error("Familjenamnet behöver minst två tecken.");
  }

  return requireData(
    await appDb
      .rpc("update_workspace", { p_name: name, p_workspace_id: id })
      .single()
  );
}

async function deleteRows(table, workspaceId) {
  await requireData(await appDb.from(table).delete().eq("workspace_id", workspaceId));
}

async function deleteFamilyDirectly(id) {
  await deleteRows("score_events", id);
  await deleteRows("children", id);
  await deleteRows("invites", id);

  const workspaceDelete = await appDb
    .from("workspaces")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (workspaceDelete.error) {
    await deleteRows("workspace_members", id);
    const retry = await appDb.from("workspaces").delete().eq("id", id).select("id").maybeSingle();
    requireData(retry);
    return;
  }

  await deleteRows("workspace_members", id);
}

export async function deleteFamily(id) {
  const result = await appDb.rpc("delete_workspace", { p_workspace_id: id });
  if (!result.error) {
    return result.data;
  }

  await deleteFamilyDirectly(id);
}
