import { Router } from "express";
import { body, validationResult } from "express-validator";
import mongoose from "mongoose";
import Task from "../models/Task.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();
router.use(protect);

const validateTask = [
  body("title").trim().notEmpty().withMessage("Task title is required.").isLength({ max: 100 }).withMessage("Title must be 100 characters or fewer."),
  body("description").optional({ nullable: true }).isLength({ max: 500 }).withMessage("Description must be 500 characters or fewer."),
  body("priority").optional().isIn(["Low", "Medium", "High"]).withMessage("Choose a valid priority."),
  body("category").optional().isIn(["Personal", "College", "Work", "Health", "Other"]).withMessage("Choose a valid category."),
  body("dueDate").optional({ nullable: true, checkFalsy: true }).isISO8601().withMessage("Choose a valid due date.")
];
function check(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg });
  next();
}
function validId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid task ID." });
  next();
}

router.get("/stats/summary", async (req, res, next) => {
  try {
    const tasks = await Task.find({ user: req.userId }).select("completed dueDate");
    const now = new Date(); now.setHours(0, 0, 0, 0);
    const overdue = tasks.filter(t => !t.completed && t.dueDate && new Date(t.dueDate) < now).length;
    res.json({
      total: tasks.length,
      completed: tasks.filter(t => t.completed).length,
      pending: tasks.filter(t => !t.completed).length,
      overdue
    });
  } catch (error) { next(error); }
});

router.get("/", async (req, res, next) => {
  try {
    const filter = { user: req.userId };
    if (req.query.status === "completed") filter.completed = true;
    if (req.query.status === "pending") filter.completed = false;
    if (req.query.priority && ["Low", "Medium", "High"].includes(req.query.priority)) filter.priority = req.query.priority;
    if (req.query.search) filter.title = { $regex: req.query.search.slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    const tasks = await Task.find(filter).sort({ completed: 1, dueDate: 1, createdAt: -1 });
    res.json({ tasks });
  } catch (error) { next(error); }
});

router.post("/", validateTask, check, async (req, res, next) => {
  try {
    const { title, description, category, priority, dueDate } = req.body;
    const task = await Task.create({ user: req.userId, title, description, category, priority, dueDate: dueDate || null });
    res.status(201).json({ task });
  } catch (error) { next(error); }
});

router.get("/:id", validId, async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.userId });
    if (!task) return res.status(404).json({ message: "Task not found." });
    res.json({ task });
  } catch (error) { next(error); }
});

router.put("/:id", validId, validateTask, check, async (req, res, next) => {
  try {
    const { title, description, category, priority, dueDate } = req.body;
    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, user: req.userId },
      { title, description, category, priority, dueDate: dueDate || null },
      { new: true, runValidators: true }
    );
    if (!task) return res.status(404).json({ message: "Task not found." });
    res.json({ task });
  } catch (error) { next(error); }
});

router.patch("/:id/complete", validId, async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.userId });
    if (!task) return res.status(404).json({ message: "Task not found." });
    task.completed = !task.completed;
    await task.save();
    res.json({ task });
  } catch (error) { next(error); }
});

router.delete("/:id", validId, async (req, res, next) => {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!task) return res.status(404).json({ message: "Task not found." });
    res.json({ message: "Task deleted successfully." });
  } catch (error) { next(error); }
});

export default router;
