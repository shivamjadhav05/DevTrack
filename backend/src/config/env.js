import dotenv from "dotenv";

dotenv.config({ quiet: true });

const REQUIRED = ["MONGO_URI", "JWT_SECRET"];

const missing = REQUIRED.filter((key) => !process.env[key]);

if (missing.length > 0) {
  console.error(
    `Missing required environment variable(s): ${missing.join(", ")}.\n` +
      "Copy backend/.env.example to backend/.env and fill in the values."
  );
  process.exit(1);
}

// A short secret makes tokens easy to forge by brute force
const MIN_JWT_SECRET_LENGTH = 32;

if (process.env.JWT_SECRET.length < MIN_JWT_SECRET_LENGTH) {
  console.error(
    `JWT_SECRET must be at least ${MIN_JWT_SECRET_LENGTH} characters long.`
  );
  process.exit(1);
}

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  mongoUri: process.env.MONGO_URI,
  // Frontend origin(s) allowed by CORS; comma-separated for several
  // (e.g. "https://devtrack.vercel.app,http://localhost:5173")
  clientUrls: (process.env.CLIENT_URL || "http://localhost:5173")
    .split(",")
    .map((url) => url.trim().replace(/\/+$/, ""))
    .filter(Boolean),
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
};

env.isProduction = env.nodeEnv === "production";

export default env;
