import mongoose from 'mongoose';

const wasteRequestSchema = new mongoose.Schema({
  requester: {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    name: { type: String, required: true },
    email: { type: String, default: '' },
    phone: { type: String, required: true }
  },
  wasteType: {
    type: String,
    enum: ['Bulk Dry Waste', 'E-Waste', 'Hazardous Chemicals/Paint', 'Recyclable Plastic', 'Organic / Garden Greenery'],
    required: true
  },
  estimatedWeight: { type: String, required: true }, // e.g. "25-30 kg", "2 cartloads"
  pickupAddress: { type: String, required: true },
  ward: { type: String, default: '' },
  location: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true }
  },
  preferredDate: { type: Date, required: true },
  preferredTimeSlot: { 
    type: String, 
    enum: ['Morning (08:00 AM - 12:00 PM)', 'Afternoon (12:00 PM - 04:00 PM)', 'Evening (04:00 PM - 07:00 PM)'],
    default: 'Morning (08:00 AM - 12:00 PM)' 
  },
  specialInstructions: { type: String, default: '' },
  status: {
    type: String,
    enum: ['Requested', 'Scheduled', 'Assigned', 'Collected', 'Cancelled'],
    default: 'Requested'
  },
  assignedWorker: {
    workerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    name: { type: String, default: '' },
    phone: { type: String, default: '' }
  },
  collectedAt: { type: Date },
  createdAt: { type: Date, default: Date.now }
});

const WasteRequest = mongoose.model('WasteRequest', wasteRequestSchema);
export default WasteRequest;
