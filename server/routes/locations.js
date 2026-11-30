import express from 'express';
import { wards } from '../data/wards.js';

const router = express.Router();

router.get('/wards', (req, res) => {
  const search = String(req.query.search || '').trim().toLowerCase();
  const city = String(req.query.city || '').trim().toLowerCase();
  const result = wards.filter((ward) =>
    (!city || ward.city.toLowerCase() === city || ward.name.toLowerCase() === city) &&
    (!search || `${ward.city} ${ward.name} ${ward.number}`.toLowerCase().includes(search))
  );
  res.json(result);
});

router.get('/search', (req, res) => {
  const search = String(req.query.q || req.query.search || '').trim().toLowerCase();
  res.json(wards.filter((location) => !search || `${location.city} ${location.name}`.toLowerCase().includes(search)));
});

export default router;
