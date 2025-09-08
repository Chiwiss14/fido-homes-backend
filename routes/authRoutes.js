const express = require("express");
const router = express.Router();

const authController = require("../controllers/authController");
const { identifier } = require("../middleware/identification"); 
const { registerSchema, loginSchema,verifyCodeSchema,resetPasswordSchema,changePasswordSchema  } = require("../middleware/validator");

// Routes
router.post("/register", authController.register);
router.post("/login", authController.login);
router.post("/logout", authController.logout);
router.patch("/reset-password", authController.resetPassword);
router.patch("/resend-code", authController.resendVerificationCode);
router.patch("/verify-code", authController.verifyCode);
router.patch("/change-password", identifier, authController.changePassword);

module.exports = router;