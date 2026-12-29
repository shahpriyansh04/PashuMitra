const JsonResponse = require('./JsonResponse');
const { runWithRequestKeys } = require('./requestKeys');

let TryCatch = function (handler) {
  this.handler = handler;
};

/**
 * Runs a controller with the request's own provider keys and turns a thrown
 * error into the standard JSON error response.
 */
TryCatch.prototype.tryCatchGlobe = function () {
  return async (req, res) => {
    try {
      await runWithRequestKeys(req, () => this.handler(req, res));
    } catch (error) {
      console.error(`${req.method} ${req.path} failed:`, error.message || error);
      if (res.headersSent) return;
      res.locals.data = { isVaild: false };
      res.locals.message = error.message || error;
      new JsonResponse(req, res).jsonError();
    }
  };
};

module.exports = TryCatch;
