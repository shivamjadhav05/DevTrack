import { Activity } from "../models/index.js";

// Records an entry in the user's activity history.
// A logging failure is reported in the server log but never fails the
// request: the project/task/deployment change itself already succeeded.
export default async function logActivity(owner, type, title, description, entityId = null) {
  try {
    await Activity.create({ owner, type, title, description, entityId });
  } catch (error) {
    console.error(`Failed to log activity "${title}": ${error.message}`);
  }
}
