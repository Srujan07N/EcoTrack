import mongoose from 'mongoose';

const themeSchema = new mongoose.Schema({
  name: { type: String, default: 'Default EcoTrack Brand' },
  primaryColor: { type: String, default: '#176B4D' },
  deepGreen: { type: String, default: '#124936' },
  accentColor: { type: String, default: '#2D8A68' },
  mainBg: { type: String, default: '#F6F8F6' },
  surface: { type: String, default: '#FFFFFF' },
  mainText: { type: String, default: '#18231F' },
  secondaryText: { type: String, default: '#69766F' },
  border: { type: String, default: '#E3E9E4' },
  subtleSurface: { type: String, default: '#EAF4EE' },
  sidebarBg: { type: String, default: '#12251D' },
  sidebarText: { type: String, default: '#EAF4EE' },
  sidebarActive: { type: String, default: '#176B4D' },
  fontFamily: { type: String, default: 'Inter' },
  borderRadius: { type: String, default: '8px' },
  density: { type: String, default: 'normal' }, // compact, normal, comfortable
  mode: { type: String, enum: ['light', 'dark', 'system'], default: 'light' },
  updatedBy: { type: String, default: 'System Admin' },
  updatedAt: { type: Date, default: Date.now }
});

const Theme = mongoose.model('Theme', themeSchema);
export default Theme;
