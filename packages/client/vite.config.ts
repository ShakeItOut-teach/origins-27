import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { languagePreload } from "./src/languagePreload";

export default defineConfig({
  plugins: [react(), languagePreload()],
  build: { target: "es2022", sourcemap: true },
});
