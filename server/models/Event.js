import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  category: {
    type: String,
    enum: ['Community Cleanup', 'Tree Plantation', 'E-Waste Drive', 'Riverbank Restoration', 'Awareness Workshop'],
    default: 'Community Cleanup'
  },
  date: { type: Date, required: true },
  time: { type: String, default: '07:30 AM - 11:00 AM' },
  locationName: { type: String, required: true },
  address: { type: String, default: '' },
  coordinates: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true }
  },
  organizer: { type: String, default: 'EcoTrack City Board' },
  maxParticipants: { type: Number, default: 50 },
  participants: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    name: { type: String },
    registrationCode: { type: String },
    registeredAt: { type: Date, default: Date.now },
    attendanceStatus: { type: String, enum: ['Registered', 'Attended', 'No-show'], default: 'Registered' },
    attendanceMarkedAt: { type: Date },
    attendanceNote: { type: String, default: '' },
    pointsAwarded: { type: Boolean, default: false }
  }],
  pointsReward: { type: Number, default: 100 },
  bannerImage: { type: String, default: '' },
  status: {
    type: String,
    enum: ['Upcoming', 'Ongoing', 'Completed'],
    default: 'Upcoming'
  },
  createdAt: { type: Date, default: Date.now }
});

const Event = mongoose.model('Event', eventSchema);
export default Event;
