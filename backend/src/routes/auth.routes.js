import express from "express";
import {
  register,
  login,
  changeDefaultPassword,
  forgotPassword,
  verifyOTP,
  resetPassword,
  getMe,
} from "../controllers/auth.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.post("/register",               register);
router.post("/login",                  login);
router.post("/change-password",        authenticate, changeDefaultPassword);
router.post("/forgot-password",        forgotPassword);
router.post("/verify-otp",             verifyOTP);
router.post("/reset-password",         resetPassword);
router.get("/me",                      authenticate, getMe);

export default router;