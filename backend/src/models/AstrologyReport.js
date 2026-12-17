const mongoose = require('mongoose');

const astrologyReportSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  fullName: { type: String, required: true, trim: true },
  birthDate: { type: String, required: true },
  birthTime: { type: String, required: true },
  birthLocation: { type: String, required: true, trim: true },
  latitude: { type: Number, required: true },
  longitude: { type: Number, required: true },
  timezone: { type: Number, required: true },
  timezoneIana: { type: String, required: true },
  utcOffset: { type: Number, required: true },
  reportData: { type: mongoose.Schema.Types.Mixed, required: true }
}, { timestamps: true });

module.exports = mongoose.models.AstrologyReport || mongoose.model('AstrologyReport', astrologyReportSchema);
