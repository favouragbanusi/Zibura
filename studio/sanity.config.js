import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { schemaTypes } from "./schemas";

// Site settings is one entry, so it gets its own spot at the top of the menu.
const structure = (S) =>
  S.list().title("Zibura").items([
    S.listItem().title("Site settings").id("siteSettings").child(S.document().schemaType("siteSettings").documentId("siteSettings")),
    S.divider(),
    ...S.documentTypeListItems().filter((i) => i.getId() !== "siteSettings")
  ]);

export default defineConfig({
  name: "zibura",
  title: "Zibura",
  projectId: "fketmxf5",
  dataset: "production",
  plugins: [structureTool({ structure })],
  schema: { types: schemaTypes },
  document: {
    // Site settings stays a single entry: no New or Delete buttons for it.
    actions: (prev, { schemaType }) => (schemaType === "siteSettings" ? prev.filter((a) => ["publish", "discardChanges", "restore"].includes(a.action)) : prev),
    newDocumentOptions: (prev) => prev.filter((t) => t.templateId !== "siteSettings")
  }
});
