const {
  registerSchema,
  loginSchema,
  changePasswordSchema,
  verifyCodeSchema,
} = require("../middleware/validator");

const { doHash, doHashValidation, hmacHash } = require("../utils/hashing");
const User = require("../models/usersModel");
const jwt = require("jsonwebtoken");
const transporter = require("../middleware/sendMail");

exports.register = async (req, res) => {
  // Validate the request body against the register schema
  const { error } = registerSchema.validate(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  const { name, email, password } = req.body;

  try {
    // Check if the user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: "User already exists" });
    }

    // Hash the password
    const saltRounds = 10;
    const hashedPassword = await doHash(password, saltRounds);

    // Generate a 6-digit verification code
    const verificationCode = Math.floor(
      100000 + Math.random() * 900000
    ).toString();
    const hashedCode = await doHash(verificationCode, 10);

    const newUser = new User({
      name,
      email,
      password: hashedPassword,
      verificationCode: hashedCode, // bcrypt hash
      verificationCodeExpiresAt: Date.now() + 30 * 60 * 1000, // <-- match schema
      verified: false,
    });

    await newUser.save();

    // Send the verification code via email
    const mailOptions = {
      from: process.env.NODE_CODE_SENDING_EMAIL_ADDRESS,
      to: email,
      subject: "Verify Your Fido-Homes Account",
      text: `Your verification code is: ${verificationCode}. This code is valid for 30 minutes.`,
    };

    transporter.sendMail(mailOptions, (err, info) => {
      if (err) {
        console.error("Error sending email:", err);
        // Even if email fails, user is created, but you might want to return a different status
        return res.status(500).json({
          message:
            "User registered, but an error occurred sending verification email.",
        });
      } else {
        console.log("Email sent:", info.response);
        return res.status(201).json({
          message:
            "User registered successfully. Please check your email for the verification code.",
        });
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};

exports.verifyCode = async (req, res) => {
  const { email, code } = req.body;

  try {
    const user = await User.findOne({ email }).select(
      "+verificationCode +verificationCodeExpiresAt"
    );
    if (!user) {
      return res.status(400).json({ error: "User not found" });
    }

    if (Date.now() > user.verificationCodeExpiresAt) {
      return res.status(400).json({ error: "Verification code expired" });
    }

    const isMatch = await doHashValidation(code, user.verificationCode);
    if (!isMatch) {
      return res.status(400).json({ error: "Invalid verification code" });
    }

    user.verified = true;
    user.verificationCode = undefined;
    user.verificationCodeExpiresAt = undefined;
    await user.save();

    res.status(200).json({ message: "Account verified successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  try {
    const { error } = loginSchema.validate({ email, password });

    if (error) {
      return res.status(401).json({
        success: false,
        message: error.details[0].message,
      });
    }

    const existingUser = await User.findOne({ email }).select("+password");

    if (!existingUser) {
      return res.status(401).json({
        success: false,
        message: "User does not exist",
      });
    }

    // Block unverified users
    if (!existingUser.verified) {
      return res.status(403).json({
        success: false,
        message: "Please verify your account before logging in",
      });
    }

    const isPasswordValid = await doHashValidation(
      password,
      existingUser.password
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    const token = jwt.sign(
      {
        userId: existingUser._id,
        email: existingUser.email,
        verified: existingUser.verified,
        role: existingUser.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "3d" }
    );

    res.cookie("Authorization", "Bearer " + token, {
      expires: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      httpOnly: process.env.NODE_ENV === "production",
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    });

    // Remove password before sending user object
    const userWithoutPassword = existingUser.toObject();
    delete userWithoutPassword.password;

    res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: userWithoutPassword, // <-- send user with role
    });
  } catch (error) {
    console.error("Error during login:", error);
    res.status(500).json({
      success: false,
      message: "Server error during login",
      error: error.message,
    });
  }
};

exports.changePassword = async (req, res) => {
  // Validate the request body against the change password schema
  const { error } = changePasswordSchema.validate(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  const { email, oldPassword, newPassword } = req.body;

  try {
    // Check if the user exists
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ error: "User not found" });
    }

    // Validate the old password
    const isOldPasswordValid = await doHashValidation(
      oldPassword,
      user.password
    );
    if (!isOldPasswordValid) {
      return res.status(400).json({ error: "Old password is incorrect" });
    }

    // Hash the new password
    const saltRounds = 10;
    const hashedNewPassword = await doHash(newPassword, saltRounds);

    // Update the user's password
    user.password = hashedNewPassword;
    await user.save();

    res.status(200).json({ message: "Password changed successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};
exports.resendVerificationCode = async (req, res) => {
  // Validate the request body against the verify code schema
  const { error } = verifyCodeSchema.validate(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  const { email } = req.body;

  try {
    // Check if the user exists
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ error: "User not found" });
    }

    // Generate a 6-digit verification code
    const verificationCode = Math.floor(
      100000 + Math.random() * 900000
    ).toString();

    // Hash the verification code using HMAC
    const hmacKey = process.env.HMACH_VERIFICATION_CODE_SECRET;
    const hashedCode = hmacHash(verificationCode, hmacKey);

    // Store the hashed code and its expiration time in the user's record
    user.verificationCode = hashedCode;
    user.codeExpiration = Date.now() + 15 * 60 * 1000; // Code valid for 15 minutes
    await user.save();

    // Send the verification code via email
    const mailOptions = {
      from: process.env.NODE_CODE_SENDING_EMAIL_ADDRESS,
      to: email,
      subject: "Your Password Reset Verification Code",
      text: `Your password reset verification code is: ${verificationCode}. This code is valid for 15 minutes.`,
    };

    transporter.sendMail(mailOptions, (err, info) => {
      if (err) {
        console.error("Error sending email:", err);
        return res
          .status(500)
          .json({ error: "Error sending verification code email" });
      } else {
        console.log("Email sent:", info.response);
        return res
          .status(200)
          .json({ message: "Verification code sent to email" });
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};

exports.resetPassword = async (req, res) => {
  // Validate the request body against the change password schema
  const { error } = changePasswordSchema.validate(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  const { email, newPassword } = req.body;

  try {
    // Check if the user exists
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ error: "User not found" });
    }

    // Hash the new password
    const saltRounds = 10;
    const hashedNewPassword = await doHash(newPassword, saltRounds);

    // Update the user's password
    user.password = hashedNewPassword;
    await user.save();

    res.status(200).json({ message: "Password reset successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};

exports.logout = async (req, res) => {
  res.clearCookie("Authorization"); // Clear the cookie
  res.status(200).json({
    success: true,
    message: "Logout successful",
  });
};
