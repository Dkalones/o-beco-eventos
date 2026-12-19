import { createStart } from "@tanstack/react-start";

// Plataforma neutra: sem middlewares específicos do Base44 ou Cloudflare.
export const startInstance = createStart(() => ({}));
