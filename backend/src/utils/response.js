function sendSuccess(res, data, statusCode = 200) {
  return res.status(statusCode).json({ data });
}

function sendPaginated(res, data, meta, statusCode = 200) {
  return res.status(statusCode).json({ data, meta });
}

module.exports = { sendSuccess, sendPaginated };
