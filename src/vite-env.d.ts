/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_MODE: string;
  readonly VITE_API_BASE_URL: string;
  readonly VITE_COGNITO_DOMAIN: string;
  readonly VITE_COGNITO_CLIENT_ID: string;
  readonly VITE_COGNITO_REDIRECT_URI: string;
  readonly VITE_COGNITO_LOGOUT_URI: string;
  readonly VITE_COGNITO_CT_ADMIN_GROUP: string;
  readonly VITE_COGNITO_COE_ADMIN_GROUP: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
