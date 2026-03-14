import express from "express";
import { login, signup, changePassword, forgotPassword } from "../controllers/auth.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.post("/login", login);
router.post("/signup", signup);
router.post("/change-password", authenticate, changePassword);
router.post("/forgot-password", forgotPassword);

export default router;
