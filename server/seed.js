import dotenv from 'dotenv';
import mongoose from 'mongoose';
import User from './models/User.js';
import Report from './models/Report.js';
import WasteRequest from './models/WasteRequest.js';
import Event from './models/Event.js';
import { Reward, Redemption } from './models/Reward.js';
import Theme from './models/Theme.js';
import { Notification, Feedback, AuditLog } from './models/SystemLogs.js';
import connectDB from './config/db.js';

dotenv.config();

const seedDatabase = async () => {
  await connectDB();
  console.log('[Seeding] Clearing existing collections...');

  await Promise.all([
    User.deleteMany({}),
    Report.deleteMany({}),
    WasteRequest.deleteMany({}),
    Event.deleteMany({}),
    Reward.deleteMany({}),
    Redemption.deleteMany({}),
    Theme.deleteMany({}),
    Notification.deleteMany({}),
    Feedback.deleteMany({}),
    AuditLog.deleteMany({})
  ]);

  console.log('[Seeding] Creating standard platform user accounts...');

  const defaultPassword = 'password123';

  const admin = await User.create({
    name: 'Aarav Sharma',
    email: 'admin@ecotrack.org',
    password: process.env.SEED_ADMIN_PASSWORD || defaultPassword,
    role: 'admin',
    phone: '+91 98450 11223',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    ward: 'HQ Ward 1',
    ecoPoints: 1250,
    badge: 'Chief Environmental Officer'
  });

  const worker = await User.create({
    name: 'Rajesh Kumar',
    email: 'worker@ecotrack.org',
    password: process.env.SEED_WORKER_PASSWORD || defaultPassword,
    role: 'worker',
    phone: '+91 98765 43210',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    ward: 'Ward 150 - Bellandur',
    assignedZone: 'Ward 150 - Bellandur',
    workerStatus: 'Available',
    ecoPoints: 340,
    badge: 'Senior Field Specialist'
  });

  const citizen = await User.create({
    name: 'Ananya Iyer',
    email: 'citizen@ecotrack.org',
    password: process.env.SEED_CITIZEN_PASSWORD || defaultPassword,
    role: 'citizen',
    phone: '+91 99887 11223',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80',
    ward: 'Ward 12 - Indiranagar',
    ecoPoints: 790,
    badge: 'Eco Champion'
  });

  console.log('[Seeding] Creating Initial Environmental Reports...');

  // Initial Reports waiting for Admin verification and worker assignment
  await Report.create([
    {
      title: 'Severe Illegal Waste Dumping & Chemical Residue in Bellandur Buffer',
      description: 'Extensive illegal dumping of commercial construction debris mixed with corrosive industrial solvent drums directly on protected lake wetland. Toxic chemical fumes reported by morning residents.',
      category: 'Illegal Waste Dumping',
      severity: 'Critical',
      priority: 'Urgent',
      status: 'Pending Verification',
      estimatedVolume: 'Approx 90 sq. meters, ~8 truckloads of masonry and toxic plastics',
      hazardFlags: ['Near Water Body / Drinking Source', 'Flammable / Fire Risk', 'Toxic Odors or Fumes'],
      location: {
        address: 'Survey 42, Outer Ring Road, Bellandur Lake Buffer',
        landmark: 'Opposite EcoSpace Tech Park Gate 4',
        ward: 'Ward 150 - Bellandur',
        pincode: '560103',
        lat: 12.9344,
        lng: 77.6748
      },
      geoGeometry: {
        type: 'Polygon',
        coordinates: [
          [12.9348, 77.6740],
          [12.9354, 77.6756],
          [12.9342, 77.6760],
          [12.9338, 77.6742],
          [12.9348, 77.6740]
        ]
      },
      images: ['https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&w=800&q=80'],
      reportedBy: {
        name: 'Ananya Iyer',
        email: 'ananya.citizen@gmail.com',
        phone: '+91 99887 11223'
      },
      timeline: [
        {
          status: 'Report Submitted',
          timestamp: new Date(Date.now() - 3600000 * 12),
          note: 'Logged with geolocation coordinates and polygon area demarcation.',
          actorName: 'Ananya Iyer',
          actorRole: 'citizen'
        }
      ],
      ecoPointsAwarded: 50
    },
    {
      title: 'Industrial Chemical Effluent Discharging into Vrishabhavathi Drain',
      description: 'Deep purple chemical wastewater discharging directly from an unmapped conduit into stormwater channel. Severe pungent ammonia fumes causing nausea in adjacent commercial block.',
      category: 'Industrial Effluents / Water Pollution',
      severity: 'Critical',
      priority: 'Urgent',
      status: 'Pending Verification',
      estimatedVolume: 'Continuous stream along 280-meter channel perimeter',
      hazardFlags: ['Near Water Body / Drinking Source', 'Toxic Odors or Fumes'],
      location: {
        address: '4th Cross, Peenya Industrial Area Phase 2',
        landmark: 'Behind Peenya Electricity Substation',
        ward: 'Ward 28 - Peenya',
        pincode: '560058',
        lat: 13.0315,
        lng: 77.5186
      },
      geoGeometry: {
        type: 'LineString',
        coordinates: [
          [13.0310, 77.5175],
          [13.0318, 77.5189],
          [13.0325, 77.5202],
          [13.0332, 77.5218]
        ]
      },
      images: ['https://images.unsplash.com/photo-1621451537084-482c73073a0f?auto=format&fit=crop&w=800&q=80'],
      reportedBy: {
        name: 'Vikram Patel',
        email: 'vikram.p@gmail.com',
        phone: '+91 99887 44556'
      },
      timeline: [
        {
          status: 'Report Submitted',
          timestamp: new Date(Date.now() - 3600000 * 18),
          note: 'Citizen uploaded photos and canal stretch line geometry.',
          actorName: 'Vikram Patel',
          actorRole: 'citizen'
        }
      ],
      ecoPointsAwarded: 50
    },
    {
      title: 'Plastic Litter Hotspot & Blocked Storm Drain Grating',
      description: 'Extensive accumulation of single-use plastic bottles, styrofoam cups, and delivery packaging clogging the storm drainage inlet. Stagnant water pooling onto pedestrian sidewalk.',
      category: 'Plastic Litter Hotspot',
      severity: 'Medium',
      priority: 'Medium',
      status: 'Pending Verification',
      estimatedVolume: 'Approx 30 municipal collection bags, 25 sq. meters',
      hazardFlags: ['Blocking Road or Pedestrian Path', 'Adjacent to Residential Area'],
      location: {
        address: '100 Feet Road, 12th Main Junction, Indiranagar',
        landmark: 'Opposite Metro Pillar 84',
        ward: 'Ward 12 - Indiranagar',
        pincode: '560038',
        lat: 12.9784,
        lng: 77.6408
      },
      geoGeometry: {
        type: 'Point',
        coordinates: [12.9784, 77.6408]
      },
      images: ['https://images.unsplash.com/photo-1530587191325-3db32d826c18?auto=format&fit=crop&w=800&q=80'],
      reportedBy: {
        name: 'Citizen Reporter',
        email: 'citizen@ecotrack.org',
        phone: '+91 99887 11223'
      },
      timeline: [
        {
          status: 'Report Submitted',
          timestamp: new Date(Date.now() - 3600000 * 2),
          note: 'Initial report filed with street photo.',
          actorName: 'Citizen Reporter',
          actorRole: 'citizen'
        }
      ],
      ecoPointsAwarded: 50
    },
    {
      title: 'Illegal Tree Felling of Old Canopy Avenue Trees',
      description: 'Three mature Rain and Gulmohar trees stripped and severed during midnight hours without required municipal clearance certificate to increase commercial frontage visibility.',
      category: 'Unauthorized Tree Cutting',
      severity: 'High',
      priority: 'High',
      status: 'Pending Verification',
      estimatedVolume: '3 large mature trees, fallen branches across 45-meter avenue',
      hazardFlags: ['Blocking Road or Pedestrian Path'],
      location: {
        address: 'ITPL Main Road, Hoodi Circle',
        landmark: 'Opposite Metro Station Pillar 128',
        ward: 'Ward 24 - Whitefield',
        pincode: '560066',
        lat: 12.9926,
        lng: 77.7155
      },
      geoGeometry: {
        type: 'LineString',
        coordinates: [
          [12.9920, 77.7145],
          [12.9926, 77.7155],
          [12.9932, 77.7168]
        ]
      },
      images: ['https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=800&q=80'],
      reportedBy: {
        name: 'Sneha Reddy',
        email: 'sneha.reddy@gmail.com',
        phone: '+91 99887 77889'
      },
      timeline: [
        {
          status: 'Report Submitted',
          timestamp: new Date(Date.now() - 3600000 * 20),
          note: 'Avenue line stretch marked on map.',
          actorName: 'Sneha Reddy',
          actorRole: 'citizen'
        }
      ],
      ecoPointsAwarded: 50
    },
    {
      title: 'Major Underground Sewage Main Burst & Roadside Inundation',
      description: 'Fractured municipal sewer conduit erupting untreated raw sewage across two lanes of traffic. Health emergency due to proximity to roadside food stalls.',
      category: 'Sewage Overflow',
      severity: 'Critical',
      priority: 'Urgent',
      status: 'Pending Verification',
      estimatedVolume: 'Flooding roughly 110 sq. meters roadway',
      hazardFlags: ['Adjacent to Residential Area', 'Toxic Odors or Fumes', 'Blocking Road or Pedestrian Path'],
      location: {
        address: 'Commercial Street, 3rd Cross Junction',
        landmark: 'Adjacent to Bowring Lady Curzon Hospital',
        ward: 'Ward 77 - Tasker Town',
        pincode: '560001',
        lat: 12.9822,
        lng: 77.6083
      },
      geoGeometry: {
        type: 'Point',
        coordinates: [12.9822, 77.6083]
      },
      images: ['https://images.unsplash.com/photo-1584467735871-8e85353a8413?auto=format&fit=crop&w=800&q=80'],
      reportedBy: {
        name: 'Local Resident',
        email: 'resident@ecotrack.org',
        phone: '+91 99887 11223'
      },
      timeline: [
        {
          status: 'Report Submitted',
          timestamp: new Date(Date.now() - 3600000 * 1),
          note: 'Urgent report submitted by citizen.',
          actorName: 'Local Resident',
          actorRole: 'citizen'
        }
      ],
      ecoPointsAwarded: 50
    }
  ]);

  console.log('[Seeding] Creating Waste Requests...');

  await WasteRequest.create([
    {
      requester: {
        name: 'Indiranagar Residents Welfare Association',
        email: 'rwa.indiranagar@gmail.com',
        phone: '+91 99887 11223'
      },
      wasteType: 'Bulk Dry Waste',
      estimatedWeight: '35 kg compressed cardboard & packing foam',
      pickupAddress: '42, 12th Main Road, HAL 2nd Stage, Indiranagar',
      ward: 'Ward 12 - Indiranagar',
      location: { lat: 12.9725, lng: 77.6395 },
      preferredDate: new Date(Date.now() + 86400000 * 2),
      preferredTimeSlot: 'Morning (08:00 AM - 12:00 PM)',
      specialInstructions: 'Items stacked in porch driveway for easy pickup.',
      status: 'Requested'
    },
    {
      requester: {
        name: 'Koramangala Community Center',
        email: 'center@koramangala.org',
        phone: '+91 99887 44556'
      },
      wasteType: 'E-Waste',
      estimatedWeight: '18 kg (2 CRT monitors, UPS batteries, old cables)',
      pickupAddress: '15/B, 6th Block, Koramangala',
      ward: 'Ward 18 - Koramangala',
      location: { lat: 12.9360, lng: 77.6255 },
      preferredDate: new Date(Date.now() + 86400000 * 1),
      preferredTimeSlot: 'Afternoon (12:00 PM - 04:00 PM)',
      specialInstructions: 'Lead acid battery wrapped in plastic lining.',
      status: 'Requested'
    },
    {
      requester: {
        name: 'Palm Meadows Garden Society',
        email: 'gardens@palmmeadows.in',
        phone: '+91 99887 77889'
      },
      wasteType: 'Organic / Garden Greenery',
      estimatedWeight: '6 burlap sacks of pruned bougainvillea & lawn clippings',
      pickupAddress: 'Villa 88, Palm Meadows, Whitefield',
      ward: 'Ward 24 - Whitefield',
      location: { lat: 12.9690, lng: 77.7420 },
      preferredDate: new Date(Date.now() + 86400000 * 3),
      preferredTimeSlot: 'Morning (08:00 AM - 12:00 PM)',
      specialInstructions: 'Green waste ready next to boundary gate.',
      status: 'Requested'
    }
  ]);

  console.log('[Seeding] Creating Environmental Events...');

  await Event.create([
    {
      title: 'Bellandur Lake Catchment Restoration & Cleanup Marathon',
      description: 'Community-led marshland restoration, invasive water hyacinth clearance, and plastic boundary collection along the eastern shoreline.',
      category: 'Community Cleanup',
      date: new Date(Date.now() + 86400000 * 3),
      time: '06:30 AM - 10:30 AM',
      locationName: 'Bellandur Lake East Pier Amphitheater',
      address: 'Outer Ring Road, Bellandur, Bengaluru',
      coordinates: { lat: 12.9372, lng: 77.6710 },
      organizer: 'EcoTrack City Board & Friends of Lakes',
      maxParticipants: 100,
      participants: [],
      pointsReward: 150,
      bannerImage: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=800&q=80',
      status: 'Upcoming'
    },
    {
      title: 'Urban Native Micro-Forest Tree Plantation Drive (Miyawaki Method)',
      description: 'Planting 400 indigenous native species (Neem, Honge, Peepal, Jamun) on degraded municipal buffer land to restore bird habitats and cool urban temperatures.',
      category: 'Tree Plantation',
      date: new Date(Date.now() + 86400000 * 6),
      time: '07:00 AM - 11:00 AM',
      locationName: 'Indiranagar Defence Colony Green Park',
      address: 'Defence Colony Main Road, Indiranagar',
      coordinates: { lat: 12.9750, lng: 77.6430 },
      organizer: 'EcoTrack Urban Forestry Team',
      maxParticipants: 80,
      participants: [],
      pointsReward: 200,
      bannerImage: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=800&q=80',
      status: 'Upcoming'
    },
    {
      title: 'Citywide Safe E-Waste Collection & Circular Recycling Carnival',
      description: 'Safely drop off obsolete laptops, mobile phones, printed circuit boards, and CFL tubes. Enjoy educational stalls on battery disposal and zero-waste living.',
      category: 'E-Waste Drive',
      date: new Date(Date.now() + 86400000 * 10),
      time: '09:00 AM - 04:00 PM',
      locationName: 'Koramangala Indoor Stadium Plaza',
      address: '80 Feet Road, Koramangala 4th Block',
      coordinates: { lat: 12.9340, lng: 77.6210 },
      organizer: 'State Pollution Control Board & EcoTrack',
      maxParticipants: 250,
      participants: [],
      pointsReward: 100,
      bannerImage: 'https://images.unsplash.com/photo-1530587191325-3db32d826c18?auto=format&fit=crop&w=800&q=80',
      status: 'Upcoming'
    }
  ]);

  console.log('[Seeding] Creating Eco-Rewards...');

  await Reward.create([
    {
      title: 'Indigenous Native Sapling Kit (3 Potted Saplings)',
      description: 'Cultivated nursery saplings (Neem, Tulsi, Wild Almond) with organic vermicompost pack and terracotta pots.',
      category: 'Native Saplings',
      pointsCost: 150,
      stock: 45,
      iconName: 'TreePine',
      partner: 'State Forest Department'
    },
    {
      title: 'Zero-Waste Organic Cotton Kit & Bamboo Cutlery',
      description: 'Heavy duty unbleached canvas tote, reusable bamboo straws, cutlery kit, and stainless steel thermos flask.',
      category: 'Eco Merchandise',
      pointsCost: 200,
      stock: 30,
      iconName: 'ShoppingBag',
      partner: 'EarthFirst Sustainable Living'
    },
    {
      title: 'Public Transit Smart Card (1 Month Unlimited City Metro)',
      description: 'Sponsored monthly transit pass promoting public transportation usage and reduced personal vehicle emissions.',
      category: 'Public Transit Pass',
      pointsCost: 450,
      stock: 15,
      iconName: 'Train',
      partner: 'City Metro Rail Corp'
    },
    {
      title: 'Home Aerobic Kitchen Compost Starter Kit',
      description: 'Dual-tier odorless balcony composter with bio-enzyme sawdust bricks to turn daily wet waste into rich organic fertilizer.',
      category: 'Compost Kit',
      pointsCost: 350,
      stock: 20,
      iconName: 'Recycle',
      partner: 'Solid Waste Management Board'
    }
  ]);

  console.log('[Seeding] Creating Default Theme Settings...');

  await Theme.create({
    name: 'Default EcoTrack Brand',
    primaryColor: '#176B4D',
    deepGreen: '#124936',
    accentColor: '#2D8A68',
    mainBg: '#F6F8F6',
    surface: '#FFFFFF',
    mainText: '#18231F',
    secondaryText: '#69766F',
    border: '#E3E9E4',
    subtleSurface: '#EAF4EE',
    sidebarBg: '#12251D',
    sidebarText: '#EAF4EE',
    sidebarActive: '#176B4D',
    fontFamily: 'Inter',
    borderRadius: '8px',
    density: 'normal',
    mode: 'light',
    updatedBy: 'System Initialization'
  });

  console.log('[Seeding] Creating Notifications...');

  await Notification.create([
    {
      title: 'Welcome to EcoTrack Platform',
      message: 'Empowering citizens, field workers, and municipal authorities for cleaner, sustainable communities.',
      targetRole: 'all',
      type: 'info'
    },
    {
      title: 'Critical Incidents Pending Triage',
      message: '5 new high-severity environmental incident reports require review and worker dispatch in the Operations portal.',
      targetRole: 'admin',
      type: 'alert'
    },
    {
      title: 'New Priority Task Assigned',
      message: 'You have been assigned to inspect and remediate the Bellandur Lake buffer dumping site.',
      targetRole: 'worker',
      type: 'task'
    },
    {
      title: 'Eco-Points Credited to Your Account',
      message: 'You received 50 Eco-Points for submitting verified community environmental reports. Keep it up!',
      targetRole: 'citizen',
      type: 'reward'
    }
  ]);

  await AuditLog.create([
    {
      action: 'System Seed Initialized',
      actor: { name: 'Super Admin', role: 'admin' },
      entityType: 'System',
      details: 'Initial database bootstrap with Administrator, Field Worker, Citizen accounts, reports, campaigns, and tokens.'
    }
  ]);

  console.log('[Seeding] Complete! Standard platform accounts seeded.');
  process.exit(0);
};

seedDatabase().catch((err) => {
  console.error('[Seeding Error]', err);
  process.exit(1);
});
