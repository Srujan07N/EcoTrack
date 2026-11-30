import express from 'express';
import Theme from '../models/Theme.js';
import { AuditLog } from '../models/SystemLogs.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

const defaultThemeData = {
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
  mode: 'light'
};

// Get current active theme (Public read)
router.get('/', async (req, res) => {
  try {
    let theme = await Theme.findOne();
    if (!theme) {
      theme = await Theme.create(defaultThemeData);
    }
    res.json(theme);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update theme (Admin only)
router.put('/', protect, authorize('admin'), async (req, res) => {
  try {

    const updateData = req.body;
    updateData.updatedAt = new Date();

    let theme = await Theme.findOne();
    if (theme) {
      Object.assign(theme, updateData);
      await theme.save();
    } else {
      theme = await Theme.create(updateData);
    }

    const actorName = req.user?.name || updateData.updatedBy || 'Administrator';

    await AuditLog.create({
      action: 'Appearance & Branding Updated',
      actor: { name: actorName, role: 'admin' },
      entityType: 'Theme',
      entityId: theme._id.toString(),
      details: `Updated primaryColor: ${theme.primaryColor}, mode: ${theme.mode}, font: ${theme.fontFamily}`
    });

    res.json(theme);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Reset theme to defaults (Admin only)
router.post('/reset', protect, authorize('admin'), async (req, res) => {
  try {

    let theme = await Theme.findOne();
    if (theme) {
      Object.assign(theme, defaultThemeData);
      theme.updatedAt = new Date();
      await theme.save();
    } else {
      theme = await Theme.create(defaultThemeData);
    }

    const actorName = req.user?.name || 'Administrator';

    await AuditLog.create({
      action: 'Theme Reset to Defaults',
      actor: { name: actorName, role: 'admin' },
      entityType: 'Theme',
      entityId: theme._id.toString(),
      details: 'Restored system default color tokens & typography'
    });

    res.json(theme);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
