import "server-only";
import raw from "@/generated/manifest.json";
import { manifestSchema, type Manifest } from "./manifest/schema";

/**
 * The site's single data entry point. Parsing here means a hand-edited or stale
 * manifest fails the build loudly instead of rendering wrong numbers.
 */
export const manifest: Manifest = manifestSchema.parse(raw);
