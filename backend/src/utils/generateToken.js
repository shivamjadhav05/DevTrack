import jwt from "jsonwebtoken";
import env from "../config/env.js";

export const JWT_ALGORITHM = "HS256";

// Creates a signed login token. The payload holds only the user id
// ("sub"), so no personal data travels inside the token.
export default function generateToken(userId) {
  return jwt.sign({ sub: String(userId) }, env.jwtSecret, {
    algorithm: JWT_ALGORITHM,
    expiresIn: env.jwtExpiresIn,
  });
}
