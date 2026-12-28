export const WORKSPACE_PATH = /^\/(admin|driver|c|platform|portal|onboarding|integrations)(\/|$)/;

/** The workspace follows the chosen theme. All other pages are night, see docs/design-norrsken.md. */
export const isWorkspacePath = (pathname: string) => WORKSPACE_PATH.test(pathname);
