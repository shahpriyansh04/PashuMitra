const jwt = require("jsonwebtoken");
const JsonResponse = require('./JsonResponse');

exports.verifyToken = function (req, res, next) {
  try {
    // Prefer token from httpOnly cookie named 'token'
    let token = null;
    if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    // Fallback to Authorization header: 'Bearer <token>'
    if (!token) {
      const bearerHeader = req.headers['authorization'] || req.headers['Authorization'];
      if (bearerHeader) {
        const parts = String(bearerHeader).split(' ');
        if (parts.length === 2) token = parts[1];
      }
    }

    if (!token) throw new Error('No authorization token provided');

    req.apiUser = jwt.verify(token, process.env.JWTSECRET);
    return next();
  } catch (error) {
    res.locals.data = {
      isVaild: false,
      authorizationFailed: true,
    };
    res.locals.message = error.message || error;
    new JsonResponse(req, res).jsonError();
  }
};