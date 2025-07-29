const API_URL = 'http://localhost:4000/api/comments';

// ดึงคอมเมนต์ทั้งหมดของบทเรียน (รวมทั้งคอมเมนต์หลักและตอบกลับ)
export const getCommentsByLesson = async (courseId, lessonId, token) => {
  const res = await fetch(`${API_URL}/${courseId}/${lessonId}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    throw new Error('ไม่สามารถโหลดความคิดเห็นได้');
  }

  return res.json();
};

// สร้างคอมเมนต์ใหม่ (สามารถเป็นคอมเมนต์หลักหรือการตอบกลับก็ได้)
export const createComment = async ({ courseId, lessonId, content, parentId = null, token }) => {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      course_id: courseId,
      lesson_id: lessonId,
      content,
      parent_id: parentId, // เพิ่ม parent_id เพื่อใช้กับ reply
    }),
  });

  if (!res.ok) {
    throw new Error('ไม่สามารถส่งความคิดเห็นได้');
  }

  return res.json();
};
