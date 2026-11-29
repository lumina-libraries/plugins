import type { Manifest, TrustedEditorContext } from "@lumina/editor";
import { MaterialLoader, MeshStandardMaterial, TextureLoader } from "three";

export const manifest: Manifest = { id: "prototype-textures", version: "1.0.0", kind: "trusted", contributes: {}, activationEvents: ["onStartup"] };

const BASE_URL = `/plugins/prototype-textures`;

const FOLDER_ID = 'prefab-materials';

const GROUPS = ["Dark", "Green", "Light", "Orange", "Purple", "Red"];

const TEXTURE_NAMES = [
     // Top Row
     "Wall (Basic 2x2 Grid)",   // Labeled "WALL" in the corner, featuring a simple grid dividing the tile into four squares.
     "Fine Grid (4x4)",         // A denser grid pattern making up 16 smaller squares.
     "Grid with Crosshairs",    // A standard 2x2 grid with small "+" marks centered inside each quadrant.
     "Plain 2x2 Grid",          // A basic grid identical to the first tile, but without the text label.
     "Diamond Grid",            // A 2x2 grid intersected by diagonal lines that form a diamond shape in the center.
     "Diagonal Cross (X) Grid", // A 2x2 grid with full corner-to-corner diagonal lines forming an "X".

     // Middle Row 
     "Small Checkerboard",      // A 4x4 pattern of alternating light and dark squares.
     "Large Checkerboard",      // A 2x2 pattern of alternating light and dark squares.
     "Faint Crosshairs",        // A solid tile with four very subtle "+" marks.
     "Stairs",                  // Labeled "STAIRS", displaying a side-profile outline of a staircase.
     "Door",                    // Labeled "DOOR", showing the outline of a standard door frame.
     "Window",                  // Labeled "WINDOW", showing the outline of a square window.

     // Bottom Row 
     "floating Crosshairs"      // A plain tile with four distinct "+" marks, similar to tile #3 but without the connecting grid lines.
];

const TEXTURES = GROUPS.map(group => {

     const textures: Array<{ src: string, name: string }> = [];

     for (let i = 1; i <= TEXTURE_NAMES.length; i++) textures.push({
          src: `${BASE_URL}/assets/${group}/texture_${i.toString().padStart(2, "0")}.png`,
          name: `${group} ${TEXTURE_NAMES[i - 1]?.toLowerCase() ?? `texture ${i}`}`
     });

     return textures

}).flat();


const LOADING_MESSAGE = `
<div align="center">
  <img src="${BASE_URL}/assets/Sample.png" alt="Sample image" width="200" />
  <h3>Prototype Textures</h3>
</div>
`

export function activate(ctx: TrustedEditorContext): void {
  const loader = new TextureLoader();
  ctx.library.folder(FOLDER_ID, "Prefab Materials", 2);
  let importing = false;
  const action = ctx.library.action(FOLDER_ID, "Import Prototype Materials", BASE_URL + "/assets/button.png", async () => {
    if (importing) return;
    importing = true;
    const dialog = ctx.dialogs.markdown("Prototype textures", LOADING_MESSAGE);
    let failure: string | undefined;
    try {
      const results = await Promise.allSettled(TEXTURES.map(async ({ name, src }) => {
        const texture = await loader.loadAsync(src).catch(() => { throw Error("Could not load " + src); });
        const material = MaterialLoader.createMaterialFromType("TriplanarMaterial") as MeshStandardMaterial;
        material.map = texture;
        material.name = texture.name = name;
        return {material,texture};
      }));
      const failed = results.find(result => result.status === "rejected");
      if (failed) {
        for (const result of results) if (result.status === "fulfilled") {
          result.value.material.dispose();
          result.value.texture.dispose();
        }
        failure = String(failed.reason) + ". Check that the editor's texture files are available, then retry Import Prototype Materials.";
        return;
      }
      for (const result of results) if (result.status === "fulfilled") {
        ctx.library.addMaterial(FOLDER_ID, result.value.material, result.value.texture);
      }
      action.dispose();
    } finally {
      importing = false;
      dialog.close();
      if (failure) ctx.dialogs.markdown("Prototype texture import failed", failure);
    }
  });
}
