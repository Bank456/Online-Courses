// ✅ ใช้เฉพาะ import
import { pool } from '../config/db.js';

import express from 'express';
import {
  createCourse,
  getMyCourses,
  getCourseById,
  updateCourse,
  deleteCourse,
  getAllCourses
} from '../controllers/course.controller.js';  // ตรวจสอบการ import ให้ถูกต้อง
import { authenticate } from '../middlewares/authenticate.js';

const router = express.Router();

// 🔧 Routes
router.get('/popular', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        c.id,
        c.course_name,
        c.course_description,
        c.course_price,
        c.course_image,
        COUNT(e.id) AS total_enrolled
      FROM course c
      LEFT JOIN enroll e ON c.id = e.course_id
      GROUP BY c.id
      ORDER BY total_enrolled DESC
      LIMIT 4;
    `);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching popular courses:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});
// เพิ่ม route ค้นหา
router.get('/search', async (req, res) => {
  const keyword = req.query.keyword;

  try {
    const result = await pool.query(
      `SELECT * FROM course 
       WHERE course_name ILIKE $1 OR course_description ILIKE $1`,
      [`%${keyword}%`]
    );

    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// สร้างคอร์สใหม่
router.post('/', authenticate, createCourse);

// ดึงคอร์สที่ผู้สอนสร้าง
router.get('/mine', authenticate, getMyCourses);

// ดึงคอร์สทั้งหมด
router.get('/', getAllCourses);

// ดึงคอร์สตาม ID
router.get('/:id', getCourseById);

// อัปเดตคอร์สตาม ID
router.put('/:id', authenticate, updateCourse);

// ลบคอร์สตาม ID
router.delete('/:id', authenticate, deleteCourse);

// ✅ export router
export default router;
