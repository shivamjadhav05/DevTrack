import mongoose from "mongoose";
import toJSONPlugin from "./plugins/toJSON.js";
import { TEAM_MEMBER_STATUSES, MAX_SKILLS, EMAIL_REGEX } from "./constants.js";

// A person in a user's workspace (manager, developer, tester, ...).
// Team members are records owned by a DevTrack user; they are NOT login
// accounts and have no password. Login accounts live in the User model.
const teamMemberSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Owner is required"],
      immutable: true,
    },

    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [100, "Name cannot exceed 100 characters"],
    },

    // Optional; unique within one workspace (see index below)
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: null,
      maxlength: [254, "Email cannot exceed 254 characters"],
      match: [EMAIL_REGEX, "Please provide a valid email address"],
    },

    // Free text: one of TEAM_MEMBER_ROLES or a custom role
    role: {
      type: String,
      required: [true, "Role is required"],
      trim: true,
      maxlength: [60, "Role cannot exceed 60 characters"],
    },

    department: {
      type: String,
      trim: true,
      default: null,
      maxlength: [100, "Department cannot exceed 100 characters"],
    },

    designation: {
      type: String,
      trim: true,
      default: null,
      maxlength: [100, "Designation cannot exceed 100 characters"],
    },

    status: {
      type: String,
      enum: {
        values: TEAM_MEMBER_STATUSES,
        message: "Status must be one of: " + TEAM_MEMBER_STATUSES.join(", "),
      },
      default: "Active",
    },

    skills: {
      type: [{ type: String, trim: true, maxlength: [40, "Each skill cannot exceed 40 characters"] }],
      default: [],
      validate: {
        validator: (skills) => skills.length <= MAX_SKILLS,
        message: `A member can have at most ${MAX_SKILLS} skills`,
      },
    },
  },
  { timestamps: true }
);

// List a user's members, newest first
teamMemberSchema.index({ owner: 1, createdAt: -1 });

// One email per workspace. Members without an email (null) are not
// covered, so any number of them can exist. Different users may each add
// the same person.
teamMemberSchema.index(
  { owner: 1, email: 1 },
  { unique: true, partialFilterExpression: { email: { $type: "string" } } }
);

teamMemberSchema.plugin(toJSONPlugin);

const TeamMember = mongoose.model("TeamMember", teamMemberSchema);

export default TeamMember;
