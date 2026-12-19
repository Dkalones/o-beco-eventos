import { createStartHandler, defaultStreamHandler } from "@tanstack/react-start/server";
import { createServerEntry } from "@tanstack/react-start/server-entry";

// O Nitro espera que a entrada SSR exporte um objeto com o método fetch.
// O handler do TanStack recebe também as opções da requisição para manter
// o contexto correto de SSR e das server functions.
const startHandler = createStartHandler(defaultStreamHandler);

export default createServerEntry({
  fetch(request, options) {
    return startHandler(request, options);
  },
});
