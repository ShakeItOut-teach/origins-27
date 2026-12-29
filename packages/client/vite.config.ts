import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { emptyPage } from "./src/emptyPagePlugin";
import { languagePreload } from "./src/languagePreload";

export default defineConfig({
  plugins: [react(), emptyPage(), languagePreload()],
  build: { target: "es2022", sourcemap: true },
});
