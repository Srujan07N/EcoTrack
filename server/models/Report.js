import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  category: { 
    type: String, 
    required: true,
    enum: [
      'Illegal Waste Dumping',
      'Industrial Effluents / Water Pollution',
      'Plastic Litter Hotspot',
      'Open Burning / Air Pollution',
      'Unauthorized Tree Cutting',
      'Hazardous Chemical Spill',
      'Sewage Overflow'
    ]
  },
  severity: { 
    type: String, 
    enum: ['Low', 'Medium', 'High', 'Critical'], 
    default: 'Medium' 
  },
  priority: { 
    type: String, 
    enum: ['Low', 'Medium', 'High', 'Urgent'], 
    default: 'Medium' 
  },
  status: { 
    type: String, 
    enum: ['Pending Verification', 'Verified', 'Assigned', 'In Progress', 'Resolved', 'Review Requested', 'Reopened', 'Rejected'], 
    default: 'Pending Verification' 
  },
  estimatedVolume: { type: String, default: '' },
  hazardFlags: [{ type: String }],
  location: {
    address: { type: String, required: true },
    landmark: { type: String, default: '' },
    ward: { type: String, default: '' },
    pincode: { type: String, default: '' },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true }
  },
  geoGeometry: {
    type: { 
      type: String, 
      enum: ['Point', 'Polygon', 'LineString'], 
      default: 'Point' 
    },
    // Array of coordinates: [lat, lng] for Point, [[lat, lng], ...] for LineString/Polygon
    coordinates: { type: mongoose.Schema.Types.Mixed, default: null }
  },
  images: [{ type: String }], // Data URLs or URLs
  reportedBy: {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    name: { type: String, default: 'Anonymous Citizen' },
    email: { type: String, default: '' },
    phone: { type: String, default: '' }
  },
  assignedWorker: {
    workerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    name: { type: String, default: '' },
    phone: { type: String, default: '' },
    assignedAt: { type: Date }
  },
  resolution: {
    resolvedAt: { type: Date },
    workerNotes: { type: String, default: '' },
    actionsTaken: { type: String, default: '' },
    afterImage: { type: String, default: '' },
    verifiedByAdmin: { type: Boolean, default: false }
  },
  reviewRequest: {
    reason: { type: String, default: '' },
    requestedAt: { type: Date },
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    requestedByName: { type: String, default: '' }
  },
  citizenFeedback: {
    satisfied: { type: Boolean },
    note: { type: String, default: '' },
    submittedAt: { type: Date }
  },
  timeline: [{
    status: { type: String },
    timestamp: { type: Date, default: Date.now },
    note: { type: String },
    actorName: { type: String },
    actorRole: { type: String }
  }],
  ecoPointsAwarded: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

reportSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

const Report = mongoose.model('Report', reportSchema);
export default Report;
