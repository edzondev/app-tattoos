export const SITE_URL = "https://inkyra.app";

// La página privada de una solicitud
export const requestUrl = (token: string) => `${SITE_URL}/s/${token}`;
