import { defineConfig } from "vite";
import vinext from "vinext";
import { slideEditorPlugin } from "./scripts/editor/plugin.mjs";
export default defineConfig({
  plugins: [slideEditorPlugin(), vinext()],
  server: { watch: { useFsEvents: false } },
});
