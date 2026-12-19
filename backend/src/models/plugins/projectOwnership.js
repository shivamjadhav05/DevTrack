import mongoose from "mongoose";

// For records that belong to a project (Task, Deployment): before saving,
// confirm the referenced project exists AND belongs to the same owner.
// This stops one user attaching records to another user's project.
//
// Runs on document.save(). Query updates (findOneAndUpdate, updateMany)
// skip document middleware, so the API layer must use save() for changes
// to `project` or `owner`.
export default function projectOwnershipPlugin(schema) {
  schema.pre("validate", async function () {
    if (!this.isModified("project") && !this.isModified("owner")) return;
    if (!this.project || !this.owner) return; // "required" validators report these

    const Project = mongoose.model("Project");
    const exists = await Project.exists({ _id: this.project, owner: this.owner });

    if (!exists) {
      this.invalidate("project", "Project not found for this user", this.project);
    }
  });
}
