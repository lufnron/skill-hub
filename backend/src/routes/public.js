
const express = require('express');
const {
  getCategories,
  searchSkills,
  getSkillDetail,
  getVersions,
  downloadSkill
} = require('../controllers/publicSkills');

const router = express.Router();

router.get('/categories', getCategories);
router.get('/skills', searchSkills);
router.get('/skills/:id', getSkillDetail);
router.get('/skills/:id/versions', getVersions);
router.get('/skills/:id/download', downloadSkill);

module.exports = router;
