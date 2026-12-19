import mongoose from "mongoose";
import ApiError from "./ApiError.js";

// Loads one document by id that belongs to the given user.
// A malformed id, a missing record and another user's record all give the
// same 404, so ids of other users' data cannot be discovered.
export default async function findOwned(Model, id, owner, label) {
  const doc = mongoose.isObjectIdOrHexString(id)
    ? await Model.findOne({ _id: id, owner })
    : null;
  if (!doc) throw new ApiError(404, `${label} not found`);
  return doc;
}
