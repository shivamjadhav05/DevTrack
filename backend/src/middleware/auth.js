import jwt from "jsonwebtoken";
import env from "../config/env.js";
import { User } from "../models/index.js";
import ApiError from "../utils/ApiError.js";
import { JWT_ALGORITHM } from "../utils/generateToken.js";

// Protects a route: requires "Authorization: Bearer <token>".
// On success, sets req.user to the logged-in user (without password).
export async function protect(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    throw new ApiError(401, "Not authorized: no token provided");
  }

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret, { algorithms: [JWT_ALGORITHM] });
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      throw new ApiError(401, "Not authorized: token expired");
    }
    throw new ApiError(401, "Not authorized: invalid token");
  }

  const user = await User.findById(payload.sub);

  if (!user) {
    throw new ApiError(401, "Not authorized: user no longer exists");
  }

  req.user = user;
  next();
}
