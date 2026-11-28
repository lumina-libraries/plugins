import type {
  EditorContext,
  Manifest,
  PluginEvent,
  Value,
} from "@lumina/editor";

export const manifest: Manifest = {
  id: "batch-rename",
  version: "1.0.0",
  kind: "sandboxed",
  activationEvents: ["onPanel:rename", "onCommand:rename", "onFormat:names"],
  capabilities: [
    "scene.read",
    "scene.edit",
    "commands",
    "panels",
    "importers",
    "exporters",
  ],
  contributes: {
    commands: [{ id: "rename", title: "Rename selected objects" }],
    panels: [{ id: "rename", title: "Batch rename · prefix" }],
    importers: [
      { id: "names", title: "Import object names", extensions: [".names"] },
    ],
    exporters: [
      { id: "names", title: "Export object names", extensions: [".names"] },
    ],
  },
};
export function activate(ctx: EditorContext): void {
  ctx.commands.register("rename");
  ctx.ui.panel("rename", "Batch rename · prefix");
  ctx.importers.register("names", [".names"]);
  ctx.exporters.register("names", [".names"]);
}
export async function onEvent(
  ctx: EditorContext,
  e: PluginEvent,
): Promise<Value> {
  const ids = await ctx.scene.selection();
  const names = await Promise.all(
    ids.map(async (id) => {
      const node = await ctx.scene.read(id);
      return node && typeof node === "object" && "name" in node
        ? String(node.name)
        : "";
    }),
  );
  if (e.type === "export") return names.join("\n");
  const imported =
    e.type === "import"
      ? decodeURIComponent(
          e.bytes
            .map((byte) => "%" + byte.toString(16).padStart(2, "0"))
            .join(""),
        ).split(/\r?\n/)
      : undefined;
  if (imported && imported.length !== ids.length)
    throw Error("Provide one name per selected object");
  const prefix =
    e.type === "panel"
      ? String(e.value)
      : e.type === "command"
        ? String(e.args ?? "Object")
        : "";
  await ctx.scene.transaction(
    "Batch rename",
    ids.map((id, i) => ({
      op: "set",
      id,
      property: "name",
      value: imported?.[i] ?? prefix + " " + (i + 1),
    })),
  );
  return "Renamed " + ids.length + " objects";
}
