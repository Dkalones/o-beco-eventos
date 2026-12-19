// Authentication is handled by the standalone username/password session adapter.
export const requireUser = () => { throw new Error("Autenticação executada no cliente nesta versão local."); };
export const requireUserRoute = requireUser;
export const verifyCaller = () => requireUser;
