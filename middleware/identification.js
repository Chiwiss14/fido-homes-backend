const jwt = require("jsonwebtoken");
const User = require("../models/usersModel");

exports.identifier = async (req, res, next) => {
  console.log("FLOW: Identifier middleware started.");
  let token = null;

  // 1. Standard Bearer token
  if (req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) {
    token = req.headers.authorization.split(" ")[1];
  }
  // 2. If 'client' header indicates non-browser
  else if (req.headers.client === "not-browser" && req.headers.authorization) {
    token = req.headers.authorization;
  }
  // 3. Fallback to cookies
  else if (req.cookies && req.cookies["Authorization"]) {
    if (req.cookies["Authorization"].startsWith("Bearer ")) {
      token = req.cookies["Authorization"].split(" ")[1];
    } else {
      token = req.cookies["Authorization"];
    }
  }

  if (!token) {
    console.log("FLOW: No token found.");
    return res.status(401).json({
      success: false,
      message: "Unauthorized: No token provided or invalid format.",
    });
  }

  console.log("FLOW: Token found. Proceeding to jwt.verify().");

  try {
    // Decode the JWT
    const jwtVerified = jwt.verify(token, process.env.JWT_SECRET);
    console.log("FLOW: JWT Verified successfully:", jwtVerified);

    // Fetch user from DB
    const user = await User.findById(jwtVerified.userId);
    if (!user) {
      console.log("FLOW: User not found in DB.");
      return res.status(401).json({ success: false, message: "User not found for this token." });
    }

    // Attach user + userId (for convenience)
    req.user = user.toObject();
    req.user.userId = user._id.toString();

    console.log("FLOW: User attached to req.user. Calling next().");
    next();
  } catch (error) {
    console.error("FLOW: Token verification failed:", error);
    let errorMessage = "Invalid or expired token";
    if (error.name === "TokenExpiredError") {
      errorMessage = "Token has expired. Please login again.";
    } else if (error.name === "JsonWebTokenError") {
      errorMessage = "Invalid token signature or malformed token. Please login again.";
    }
    return res.status(401).json({
      success: false,
      message: errorMessage,
    });
  }
};
