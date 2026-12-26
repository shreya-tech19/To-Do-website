import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { body, validationResult } from "express-validator";
import User from "../models/User.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();
const issueToken = userId => jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "7d" });
const check = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg });
  next();
};

router.post("/register", [
  body("name").trim().notEmpty().withMessage("Name is required.").isLength({ max: 60 }).withMessage("Name is too long."),
  body("email").isEmail().withMessage("Enter a valid email address."),
  body("password").isLength({ min: 8 }).withMessage("Password must contain at least 8 characters.")
], check, async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) return res.status(409).json({ message: "An account with this email already exists." });
    const user = await User.create({ name, email, password: await bcrypt.hash(password, 12) });
    res.status(201).json({ token: issueToken(user._id), user: { id: user._id, name: user.name, email: user.email } });
  } catch (error) { next(error); }
});

router.post("/login", [
  body("email").isEmail().withMessage("Enter a valid email address."),
  body("password").notEmpty().withMessage("Password is required.")
], check, async (req, res, next) => {
  try {
    const user = await User.findOne({ email: req.body.email.toLowerCase() });
    if (!user || !(await bcrypt.compare(req.body.password, user.password))) {
      return res.status(401).json({ message: "Email or password is incorrect." });
    }
    res.json({ token: issueToken(user._id), user: { id: user._id, name: user.name, email: user.email } });
  } catch (error) { next(error); }
});

router.get("/me", protect, async (req, res, next) => {
  try {
    const user = await User.findById(req.userId).select("name email");
    if (!user) return res.status(404).json({ message: "Account not found." });
    res.json({ user: { id: user._id, name: user.name, email: user.email } });
  } catch (error) { next(error); }
});

export default router;
