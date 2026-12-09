import mongoose from "mongoose";

const { Schema } = mongoose;

const subtaskSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    done: { type: Boolean, default: false },
  },
  { _id: true }
);

const taskSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: "Project", default: null, index: true },
    title: { type: String, required: true, trim: true, maxlength: 300 },
    note: { type: String, default: "", trim: true, maxlength: 4000 },
    project: { type: String, default: "Inbox", trim: true },
    labels: [{ type: String, trim: true }],
    subtasks: { type: [subtaskSchema], default: [] },
    recurrence: {
      type: String,
      enum: ["none", "daily", "weekly", "monthly"],
      default: "none",
    },
    priority: { type: Number, default: 4, min: 1, max: 4 },
    dueDate: { type: Date, default: null },
    dueTime: { type: String, default: "", trim: true },
    done: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

taskSchema.index({ userId: 1, createdAt: -1 });
taskSchema.index({ projectId: 1, done: 1 });

export default mongoose.models.Task || mongoose.model("Task", taskSchema);
