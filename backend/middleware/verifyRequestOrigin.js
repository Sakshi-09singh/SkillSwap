const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);

export default function verifyRequestOrigin(req, res, next) {
  const origin = req.get("origin");
  if (safeMethods.has(req.method) || !origin) return next();

  let expectedOrigin;
  try {
    expectedOrigin = new URL(process.env.CLIENT_URL).origin;
  } catch {
    return res.status(500).json({
      success: false,
      message: "The frontend origin is not configured correctly.",
    });
  }

  let requestOrigin;
  try {
    requestOrigin = new URL(origin).origin;
  } catch {
    return res.status(403).json({
      success: false,
      message: "Requests from this origin are not allowed.",
    });
  }

  if (requestOrigin === expectedOrigin) return next();
  return res.status(403).json({
    success: false,
    message: "Requests from this origin are not allowed.",
  });
}
