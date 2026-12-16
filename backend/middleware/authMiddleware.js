import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { ACCESS_COOKIE, getJwtSecret } from "../utils/auth.js";

export default async function authenticate(req, res, next) {
  const token = req.cookies?.[ACCESS_COOKIE];

  if (!token) {
    return res.status(401).json({ success: false, message: "Please log in to continue." });
  }

  try {
    const payload = jwt.verify(token, getJwtSecret());
    const user = await User.findById(payload.sub).select("+sessionVersion +role");

    if (!user || user.isSuspended || user.sessionVersion !== payload.version) {
      return res.status(401).json({ success: false, message: "Your session has expired. Please log in again." });
    }

    req.user = user;
    return next();
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
      return res.status(401).json({ success: false, message: "Your session has expired. Please log in again." });
    }

    return next(error);
  }
}
