const express = require('express');
const jwt = require('jsonwebtoken');
const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET;

router.post('/token', (req, res) => {
  const { videoId, expiresInSeconds = 3600 } = req.body;
  const token = jwt.sign({ vid: videoId }, JWT_SECRET, {
    expiresIn: expiresInSeconds
  });
  res.json({ token });
});

module.exports = router;
