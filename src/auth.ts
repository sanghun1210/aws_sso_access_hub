const TOKEN_KEY = "dap-token";
const ACCESS_TOKEN_KEY = "dap-access-token";
const TOKEN_EXP_KEY = "dap-token-exp";
const CODE_VERIFIER_KEY = "dap-code-verifier";
const AUTH_STATE_KEY = "dap-auth-state";
let tokenExchangePromise: Promise<boolean> | null = null;

const getEnv = (key: string) => (import.meta.env[key] as string | undefined) ?? "";

const getAuthConfig = () => ({
  domain: getEnv("VITE_COGNITO_DOMAIN"),
  clientId: getEnv("VITE_COGNITO_CLIENT_ID"),
  redirectUri: getEnv("VITE_COGNITO_REDIRECT_URI"),
  logoutUri: getEnv("VITE_COGNITO_LOGOUT_URI"),
});

const base64UrlEncode = (buffer: ArrayBuffer) => {
  const bytes = new Uint8Array(buffer);
  const base64 = btoa(String.fromCharCode(...bytes));
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
};

const sha256 = async (value: string) => {
  const encoder = new TextEncoder();
  const data = encoder.encode(value);
  return crypto.subtle.digest("SHA-256", data);
};

const generateRandomString = () => {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return base64UrlEncode(array.buffer);
};

const buildAuthUrl = (path: string, params: Record<string, string>) => {
  const { domain } = getAuthConfig();
  const base = domain.startsWith("http") ? domain : `https://${domain}`;
  const url = new URL(`${base}${path}`);
  Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
  return url.toString();
};

export const isAuthenticated = () => {
  const token = localStorage.getItem(TOKEN_KEY);
  const expiresAt = Number(localStorage.getItem(TOKEN_EXP_KEY) ?? 0);
  if (!token) return false;
  if (!expiresAt) return true;
  if (Date.now() > expiresAt) {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_EXP_KEY);
    return false;
  }
  return true;
};

export const getAccessToken = () => localStorage.getItem(TOKEN_KEY);

type IdTokenClaims = {
  email?: string;
  "cognito:username"?: string;
  "cognito:groups"?: string[];
  preferred_username?: string;
};

export type UserProfile = {
  email: string;
  username: string;
  groups: string[];
  groupsStatus: "loaded" | "empty" | "missing";
};

const decodeJwtPayload = (token: string): IdTokenClaims | null => {
  const parts = token.split(".");
  if (parts.length < 2) return null;
  try {
    const normalized = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
    const payload = atob(padded);
    return JSON.parse(payload) as IdTokenClaims;
  } catch {
    return null;
  }
};

export const getIdTokenClaims = () => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return null;
  return decodeJwtPayload(token);
};

export const getUserProfile = (): UserProfile | null => {
  const claims = getIdTokenClaims();
  if (!claims) return null;
  const email = claims.email ?? "";
  const username = claims.preferred_username ?? claims["cognito:username"] ?? "";
  const hasGroupsClaim = Object.prototype.hasOwnProperty.call(claims, "cognito:groups");
  const groups = Array.isArray(claims["cognito:groups"]) ? claims["cognito:groups"] : [];
  const groupsStatus = hasGroupsClaim ? (groups.length ? "loaded" : "empty") : "missing";
  return { email, username, groups, groupsStatus };
};

export const startLogin = async () => {
  const { clientId, redirectUri } = getAuthConfig();
  const codeVerifier = generateRandomString();
  const state = generateRandomString();
  const codeChallenge = base64UrlEncode(await sha256(codeVerifier));

  sessionStorage.setItem(CODE_VERIFIER_KEY, codeVerifier);
  sessionStorage.setItem(AUTH_STATE_KEY, state);

  const loginUrl = buildAuthUrl("/login", {
    client_id: clientId,
    response_type: "code",
    scope: "openid profile email",
    redirect_uri: redirectUri,
    code_challenge_method: "S256",
    code_challenge: codeChallenge,
    state,
  });

  window.location.href = loginUrl;
};

export const logout = () => {
  const { clientId, logoutUri } = getAuthConfig();
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(TOKEN_EXP_KEY);
  const logoutUrl = buildAuthUrl("/logout", {
    client_id: clientId,
    logout_uri: logoutUri,
  });
  window.location.href = logoutUrl;
};

export const handleAuthCallback = async () => {
  if (tokenExchangePromise) {
    return tokenExchangePromise;
  }

  tokenExchangePromise = (async () => {
  const params = new URLSearchParams(window.location.search);
  const code = params.get("code");
  const state = params.get("state");
  if (!code) return false;

  const expectedState = sessionStorage.getItem(AUTH_STATE_KEY);
  if (state && expectedState && state !== expectedState) {
    throw new Error("Invalid auth state");
  }

  const codeVerifier = sessionStorage.getItem(CODE_VERIFIER_KEY) ?? "";
  const { clientId, redirectUri } = getAuthConfig();

  const body = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: clientId,
    code,
    redirect_uri: redirectUri,
    code_verifier: codeVerifier,
  });

  const tokenUrl = buildAuthUrl("/oauth2/token", {});
  const response = await fetch(tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  if (!response.ok) {
    const errorText = await response.text();
    let errorMessage = errorText || "Failed to exchange token";
    try {
      const parsed = JSON.parse(errorText) as { error?: string; error_description?: string };
      errorMessage = parsed.error_description ?? parsed.error ?? errorMessage;
    } catch {
      // Keep raw text when response isn't JSON.
    }
    throw new Error(errorMessage);
  }

  const payload = (await response.json()) as {
    access_token: string;
    id_token?: string;
    expires_in?: number;
  };
  if (payload.id_token) {
    localStorage.setItem(TOKEN_KEY, payload.id_token);
  } else {
    localStorage.setItem(TOKEN_KEY, payload.access_token);
  }
  localStorage.setItem(ACCESS_TOKEN_KEY, payload.access_token);
  if (payload.expires_in) {
    localStorage.setItem(TOKEN_EXP_KEY, String(Date.now() + payload.expires_in * 1000));
  }

  sessionStorage.removeItem(CODE_VERIFIER_KEY);
  sessionStorage.removeItem(AUTH_STATE_KEY);
  window.history.replaceState({}, document.title, window.location.pathname);
    return true;
  })();

  try {
    return await tokenExchangePromise;
  } finally {
    tokenExchangePromise = null;
  }
};
