const express = require('express');
const axios = require('axios');
const AstrologyReport = require('../models/AstrologyReport');
const authRequired = require('../middleware/auth');

const router = express.Router();
router.use(authRequired);

function validateBirthDetails(body) {
  const required = ['fullName', 'birthDate', 'birthTime', 'birthLocation', 'latitude', 'longitude', 'timezone', 'timezoneIana', 'utcOffset'];
  if (required.some((key) => body[key] === undefined || body[key] === null || body[key] === '')) {
    return 'All birth details are required';
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(body.birthDate)) return 'Enter a valid birth date';
  if (!/^\d{2}:\d{2}$/.test(body.birthTime)) return 'Enter a valid birth time';
  if (!String(body.fullName).trim()) return 'Full name is required';
  if (Math.abs(Number(body.latitude)) > 90 || Math.abs(Number(body.longitude)) > 180) {
    return 'Birth coordinates are outside valid ranges';
  }
  if (!/^[-+]?(?:14(?:\.0)?|(?:[0-9]|1[0-3])(?:\.0|\.25|\.5|\.75)?)$/.test(String(body.utcOffset))) {
    return 'Enter a valid UTC offset';
  }
  return null;
}

router.post('/generate', async (req, res) => {
  const error = validateBirthDetails(req.body);
  if (error) return res.status(400).json({ message: error });

  const [year, month, date] = req.body.birthDate.split('-').map(Number);
  const [hours, minutes] = req.body.birthTime.split(':').map(Number);
  const apiKey = process.env.ASTROLOGY_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      message: 'Astrology API key is not configured. Add ASTROLOGY_API_KEY to backend/.env.'
    });
  }

  const payload = {
    year,
    month,
    date,
    hours,
    minutes,
    seconds: 0,
    latitude: Number(req.body.latitude),
    longitude: Number(req.body.longitude),
    timezone: Number(req.body.timezone),
    config: { observation_point: 'topocentric', ayanamsha: 'lahiri', language: 'en' }
  };

  try {
    const response = await axios.post(
      'https://json.freeastrologyapi.com/planets/extended',
      payload,
      { headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey }, timeout: 20000 }
    );
    const reportData = response.data;
    const report = await AstrologyReport.create({
      userId: req.user.id,
      fullName: req.body.fullName.trim(),
      birthDate: req.body.birthDate,
      birthTime: req.body.birthTime,
      birthLocation: req.body.birthLocation.trim(),
      latitude: Number(req.body.latitude),
      longitude: Number(req.body.longitude),
      timezone: Number(req.body.timezone),
      timezoneIana: req.body.timezoneIana,
      utcOffset: Number(req.body.utcOffset),
      reportData
    });
    res.status(201).json(formatReport(report));
  } catch (err) {
    const upstreamStatus = err.response?.status;
    if (upstreamStatus) {
      return res.status(502).json({
        message: 'The astrology provider rejected or could not complete the request',
        details: err.response.data
      });
    }
    res.status(502).json({ message: 'Unable to reach the astrology provider' });
  }
});

function formatReport(row) {
  return {
    id: row._id,
    fullName: row.fullName,
    birthDate: row.birthDate,
    birthTime: row.birthTime,
    birthLocation: row.birthLocation,
    latitude: row.latitude,
    longitude: row.longitude,
    timezone: row.timezone,
    timezoneIana: row.timezoneIana,
    utcOffset: row.utcOffset,
    reportData: row.reportData,
    createdAt: row.createdAt
  };
}

router.get('/reports', async (req, res) => {
  const rows = await AstrologyReport.find({ userId: req.user.id }).sort({ createdAt: -1 });
  res.json({ reports: rows.map(formatReport) });
});

router.get('/reports/:id', async (req, res) => {
  const report = await AstrologyReport.findOne({ _id: req.params.id, userId: req.user.id });
  if (!report) return res.status(404).json({ message: 'Report not found' });
  res.json({ report: formatReport(report) });
});

module.exports = router;
