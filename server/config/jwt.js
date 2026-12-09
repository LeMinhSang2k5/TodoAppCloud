const DEV_FALLBACK_SECRET = "dev_secret_change_in_production";

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET?.trim();
  if (secret) return secret;

  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET environment variable must be set in production");
  }
  return DEV_FALLBACK_SECRET;
}

export function validateJwtConfig() {
  const secret = getJwtSecret();
  if (process.env.NODE_ENV === "production" && secret.length < 16) {
    throw new Error("JWT_SECRET must be at least 16 characters in production");
  }
  return secret;
}
