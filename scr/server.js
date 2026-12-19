import { createStartHandler, defaultStreamHandler } from "@tanstack/react-start/server";

// Entrada SSR usada pelo Nitro no runtime Node.js da Vercel.
export default createStartHandler(defaultStreamHandler);
