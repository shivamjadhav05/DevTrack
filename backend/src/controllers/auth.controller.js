import bcrypt from "bcryptjs";
import { User } from "../models/index.js";
import ApiError from "../utils/ApiError.js";
import generateToken from "../utils/generateToken.js";

// Used when the email is unknown, so a failed login takes the same time
// whether or not the account exists (prevents finding accounts by timing).
let dummyHashPromise;
const getDummyHash = () =>
  (dummyHashPromise ??= bcrypt.hash("dummy-password-for-timing", 12));

// POST /api/auth/register
export async function register(req, res) {
  const { name, email, password } = req.body;

  if (await User.exists({ email })) {
    throw new ApiError(409, "An account with this email already exists");
  }

  // The unique index on email also rejects duplicates that race past the
  // check above; the error handler returns 409 for those.
  const user = await User.create({ name, email, password });

  res.status(201).json({
    success: true,
    token: generateToken(user._id),
    user,
  });
}

// POST /api/auth/login
export async function login(req, res) {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select("+password");

  if (!user) {
    await bcrypt.compare(password, await getDummyHash());
    throw new ApiError(401, "Invalid email or password");
  }

  const isMatch = await user.comparePassword(password);

  if (!isMatch) {
    throw new ApiError(401, "Invalid email or password");
  }

  res.json({
    success: true,
    token: generateToken(user._id),
    user, // toJSON removes the password hash
  });
}

// GET /api/auth/me
export async function getMe(req, res) {
  res.json({
    success: true,
    user: req.user,
  });
}
