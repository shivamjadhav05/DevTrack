import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import toJSONPlugin from "./plugins/toJSON.js";

const BCRYPT_SALT_ROUNDS = 12;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [50, "Name cannot exceed 50 characters"],
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      trim: true,
      lowercase: true,
      unique: true,
      maxlength: [254, "Email cannot exceed 254 characters"],
      match: [EMAIL_REGEX, "Please provide a valid email address"],
    },

    // Stores the bcrypt hash, never the plain password. The plain password's
    // length is checked by the request validator before it reaches here.
    // select: false keeps it out of every query unless explicitly requested.
    password: {
      type: String,
      required: [true, "Password is required"],
      select: false,
    },
  },
  { timestamps: true }
);

// Hash the password whenever it is set or changed
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, BCRYPT_SALT_ROUNDS);
});

// Compare a plain password with the stored hash. The document must have
// been loaded with .select("+password").
userSchema.methods.comparePassword = function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.plugin(toJSONPlugin);

const User = mongoose.model("User", userSchema);

export default User;
