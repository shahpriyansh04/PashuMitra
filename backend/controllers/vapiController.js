const JsonResponse = require('../helper/JsonResponse');
const Messages = require('../constants/Message');
const { makeTherapyCall } = require('../helper/vapiService');

/**
 * Simple VAPI controller - placeholder for a calling agent integration.
 */
exports.ping = function (req, res) {
  try {
    new JsonResponse(req, res).jsonSuccess({ ok: true }, 'vapi pong');
  } catch (error) {
    res.locals.data = { isValid: false };
    res.locals.message = error.message || error;
    new JsonResponse(req, res).jsonError();
  }
};

/**
 * Call the external agent / adapter.
 * Expects application/json or form-data (no files).
 * This is a placeholder that currently echoes the payload; replace with your agent logic.
 */
exports.callAgent = async function (req, res) {
  try {
    const payload = req.body || {};

    // TODO: integrate with calling agent here (send payload to agent, await response)

    // For now, echo back the payload as proof-of-concept
    new JsonResponse(req, res).jsonSuccess({ echoed: payload }, 'vapi call received');
  } catch (error) {
    res.locals.data = { isValid: false };
    res.locals.message = error.message || error;
    new JsonResponse(req, res).jsonError();
  }
};

exports.startTherapyCall = async function (req, res) {
  try {
    const { phoneNumber, name } = req.body || {};
    if (!phoneNumber) {
      res.locals.data = { isValid: false };
      res.locals.message = 'phoneNumber is required';
      return new JsonResponse(req, res).jsonError();
    }

    const result = await makeTherapyCall(phoneNumber, name || '');
    new JsonResponse(req, res).jsonSuccess(result, 'therapy call initiated');
  } catch (error) {
    res.locals.data = { isValid: false };
    res.locals.message = error.message || error;
    new JsonResponse(req, res).jsonError();
  }
};
