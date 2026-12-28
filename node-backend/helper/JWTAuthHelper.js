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
    res.locals.status_code = 401;
    new JsonResponse(req, res).jsonError();
  }
};

/** The record in the URL must belong to the signed-in user. Use after verifyToken. */
exports.ownRecordOnly = function (req, res, next) {
  if (String(req.apiUser._id) === String(req.params.id)) return next();
  res.locals.data = { isValid: false };
  res.locals.message = 'You can only change your own account';
  res.locals.status_code = 403;
  new JsonResponse(req, res).jsonError();
};
