import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ReactPlayer from 'react-player';
import { getCommentsByLesson, createComment } from '../services/commentService';

const CourseLearnPage = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [lessons, setLessons] = useState([]);
  const [currentLessonIndex, setCurrentLessonIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [comments, setComments] = useState([]);
  const [commentInput, setCommentInput] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [collapsedComments, setCollapsedComments] = useState(new Set());

  const currentLesson = lessons[currentLessonIndex];

  const nestComments = (comments) => {
    const map = {};
    const roots = [];

    comments.forEach(comment => {
      map[comment.id] = { ...comment, replies: [] };
    });

    comments.forEach(comment => {
      if (comment.parent_id) {
        if (map[comment.parent_id]) {
          map[comment.parent_id].replies.push(map[comment.id]);
        }
      } else {
        roots.push(map[comment.id]);
      }
    });

    return roots;
  };

  useEffect(() => {
    const fetchLessons = async () => {
      try {
        const res = await fetch(`http://localhost:4000/api/courses/${id}/lessons`, {
          headers: {
            Authorization: `Bearer ${user?.token}`,
          },
        });
        const data = await res.json();
        if (Array.isArray(data)) {
          setLessons(data);
        } else {
          console.error('ข้อมูลบทเรียนไม่ใช่ array:', data);
        }
      } catch (err) {
        console.error('โหลดบทเรียนผิดพลาด:', err);
      } finally {
        setLoading(false);
      }
    };

    if (user?.token) fetchLessons();
  }, [id, user?.token]);

  useEffect(() => {
    const fetchComments = async () => {
      if (!currentLesson?.lesson_id || !user?.token) {
        setComments([]);
        return;
      }
      try {
        const data = await getCommentsByLesson(id, currentLesson.lesson_id, user.token);
        const nested = nestComments(data);
        setComments(nested);
      } catch (err) {
        console.error('โหลดความคิดเห็นผิดพลาด:', err);
      }
    };
    fetchComments();
  }, [currentLesson?.lesson_id, id, user?.token]);

  const handleSubmitComment = async (parentId = null) => {
    if (!commentInput.trim()) return;
    if (!currentLesson?.lesson_id) {
      alert('กรุณาเลือกบทเรียนก่อนส่งความคิดเห็น');
      return;
    }

    try {
      await createComment({
        courseId: id,
        lessonId: currentLesson.lesson_id,
        content: commentInput,
        token: user.token,
        parentId,
      });

      setCommentInput('');
      setReplyTo(null);

      const updated = await getCommentsByLesson(id, currentLesson.lesson_id, user.token);
      setComments(nestComments(updated));
    } catch (err) {
      console.error('ส่งความคิดเห็นไม่สำเร็จ:', err);
    }
  };

  const toggleCollapse = (commentId) => {
    setCollapsedComments(prev => {
      const newSet = new Set(prev);
      if (newSet.has(commentId)) {
        newSet.delete(commentId);
      } else {
        newSet.add(commentId);
      }
      return newSet;
    });
  };

  const renderComments = (commentList, level = 0) => {
    return commentList.map(comment => {
      const isCollapsed = collapsedComments.has(comment.id);
      const hasReplies = comment.replies && comment.replies.length > 0;

      return (
        <div
          key={comment.id}
          style={{
            marginLeft: level > 0 ? '24px' : '0',
            padding: '16px 0',
            borderBottom: level === 0 ? '1px solid #e5e7eb' : 'none',
          }}
        >
          <div style={{ display: 'flex', gap: '12px' }}>
            {/* User Avatar */}
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              backgroundColor: '#e5e7eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 'bold',
              color: '#6b7280',
              flexShrink: 0
            }}>
              {comment.username?.charAt(0).toUpperCase() || 'U'}
            </div>
            
            <div style={{ flex: 1 }}>
              {/* Username and timestamp */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                <span style={{ 
                  fontWeight: '600', 
                  color: '#111827',
                  fontSize: '15px'
                }}>
                  {comment.username || 'ผู้ใช้'}
                </span>
                <span style={{ 
                  fontSize: '12px', 
                  color: '#6b7280',
                }}>
                  {new Date(comment.created_at).toLocaleString('th-TH')}
                </span>
              </div>
              
              {/* Comment content */}
              <p style={{ 
                color: '#374151', 
                margin: '8px 0',
                lineHeight: '1.5',
                fontSize: '15px'
              }}>
                {comment.content}
              </p>
              
              {/* Action buttons */}
              <div style={{ display: 'flex', gap: '16px', marginTop: '8px' }}>
                <button
                  onClick={() => {
                    setReplyTo(prev => prev === comment.id ? null : comment.id);
                    setCommentInput('');
                  }}
                  style={{
                    color: '#3b82f6',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '14px',
                    padding: 0,
                    textDecoration: 'underline'
                  }}
                >
                  ຕອບກັບ
                </button>
                
                {hasReplies && (
                  <button
                    onClick={() => toggleCollapse(comment.id)}
                    style={{
                      color: '#6b7280',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '14px',
                      padding: 0,
                      textDecoration: 'underline'
                    }}
                  >
                    {isCollapsed ? (
                      `ສະແດງຕອບກັບ (${comment.replies.length})`
                    ) : (
                      `ປິດຕອບກັບ (${comment.replies.length})`
                    )}
                  </button>
                )}
              </div>
              
              {/* Reply input */}
              {replyTo === comment.id && (
                <div style={{ marginTop: '16px' }}>
                  <textarea
                    value={commentInput}
                    onChange={e => setCommentInput(e.target.value)}
                    placeholder="พิมพ์คำตอบ..."
                    style={{
                      width: '100%',
                      border: '1px solid #d1d5db',
                      borderRadius: '8px',
                      padding: '12px',
                      fontSize: '14px',
                      minHeight: '100px',
                      resize: 'vertical'
                    }}
                  />
                  <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                    <button
                      onClick={() => handleSubmitComment(comment.id)}
                      style={{
                        backgroundColor: '#3b82f6',
                        color: 'white',
                        padding: '8px 16px',
                        borderRadius: '8px',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '14px'
                      }}
                    >
                      ສົ່ງຕອບກັບ
                    </button>
                    <button
                      onClick={() => setReplyTo(null)}
                      style={{
                        backgroundColor: '#f3f4f6',
                        color: '#6b7280',
                        padding: '8px 16px',
                        borderRadius: '8px',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '14px'
                      }}
                    >
                      ຍົກເລີກ
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
          
          {/* Replies section */}
          {!isCollapsed && hasReplies && (
            <div style={{ 
              marginTop: '12px',
              borderLeft: level === 0 ? '2px solid #e5e7eb' : 'none',
              paddingLeft: level === 0 ? '16px' : '0'
            }}>
              {renderComments(comment.replies, level + 1)}
            </div>
          )}
        </div>
      );
    });
  };

  if (loading) return <p style={{ textAlign: 'center', marginTop: 40 }}>กำลังโหลดบทเรียน...</p>;
  if (lessons.length === 0)
    return <p style={{ textAlign: 'center', marginTop: 40, color: '#6b7280' }}>ยังไม่มีบทเรียนในคอร์สนี้</p>;

  return (
    <div style={{ display: 'flex', flexDirection: 'row', maxWidth: 1120, margin: 'auto', padding: 16, gap: 24 }}>
      <div style={{ flex: 1 }}>
        <h1 style={{ fontSize: 24, fontWeight: 'bold', color: '#1f2937', marginBottom: 16 }}>
          บทที่ {currentLessonIndex + 1}: {currentLesson?.title || currentLesson?.lesson_name}
        </h1>

        <div style={{ marginBottom: 24, borderRadius: 16, overflow: 'hidden', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
          <ReactPlayer
            url={currentLesson?.video_url}
            controls
            width="100%"
            height="450px"
            config={{
              file: {
                attributes: {
                  controlsList: 'nodownload',
                  disablePictureInPicture: true,
                },
              },
            }}
          />
        </div>

        <p style={{ color: '#4b5563', marginTop: 16, lineHeight: '1.6' }}>
          {currentLesson?.description || 'ไม่มีคำอธิบายสำหรับบทเรียนนี้'}
        </p>

        {/* Comment section */}
        <div style={{ marginTop: 40 }}>
          <h3 style={{ 
            fontSize: 20, 
            fontWeight: '600', 
            color: '#1f2937', 
            marginBottom: 24,
            paddingBottom: '12px',
            borderBottom: '1px solid #e5e7eb'
          }}>
            ຄວາມຄິດເຫັນ ({comments.length})
          </h3>

          {/* Comment input */}
          <div style={{ 
            display: 'flex', 
            gap: '12px',
            marginBottom: '32px'
          }}>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              backgroundColor: '#e5e7eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 'bold',
              color: '#6b7280',
              flexShrink: 0
            }}>
              {user?.username?.charAt(0).toUpperCase() || 'Y'}
            </div>
            
            <div style={{ flex: 1 }}>
              <textarea
                value={commentInput}
                onChange={e => setCommentInput(e.target.value)}
                placeholder="เขียนความคิดเห็น..."
                style={{
                  width: '100%',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  padding: '12px',
                  fontSize: '15px',
                  minHeight: '100px',
                  resize: 'vertical',
                  transition: 'border-color 0.2s',
                  outline: 'none'
                }}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '12px' }}>
                <button
                  onClick={() => handleSubmitComment()}
                  disabled={!commentInput.trim()}
                  style={{
                    backgroundColor: commentInput.trim() ? '#3b82f6' : '#9ca3af',
                    color: 'white',
                    padding: '10px 20px',
                    borderRadius: '8px',
                    border: 'none',
                    cursor: commentInput.trim() ? 'pointer' : 'not-allowed',
                    fontSize: '14px',
                    transition: 'background-color 0.2s'
                  }}
                >
                  ສົ່ງຄວາມຄິດເຫັນ
                </button>
              </div>
            </div>
          </div>

          {/* Comments list */}
          <div style={{ marginTop: '8px' }}>
            {comments.length === 0 ? (
              <div style={{ 
                textAlign: 'center', 
                color: '#6b7280',
                padding: '32px',
                border: '1px dashed #e5e7eb',
                borderRadius: '8px',
                backgroundColor: '#f9fafb'
              }}>
                ຍັງບໍ່ມີຄວາມຄິດເຫັນ
              </div>
            ) : (
              renderComments(comments)
            )}
          </div>
        </div>
      </div>

      {/* Lessons list */}
      <div
        style={{
          width: 320,
          backgroundColor: '#f9fafb',
          borderRadius: 16,
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
          padding: 16,
          overflowY: 'auto',
          maxHeight: 'calc(100vh - 32px)',
          position: 'sticky',
          top: 16
        }}
      >
        <h2 style={{ 
          fontSize: 18, 
          fontWeight: '600', 
          color: '#374151', 
          marginBottom: 16,
          paddingBottom: '8px',
          borderBottom: '1px solid #e5e7eb'
        }}>
          บทเรียนทั้งหมด ({lessons.length})
        </h2>
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {lessons.map((lesson, index) => (
            <li
              key={`${lesson.lesson_id}-${index}`}
              onClick={() => setCurrentLessonIndex(index)}
              style={{
                cursor: 'pointer',
                padding: '12px',
                borderRadius: '8px',
                marginBottom: '8px',
                backgroundColor: index === currentLessonIndex ? '#e0e7ff' : 'transparent',
                color: index === currentLessonIndex ? '#4338ca' : '#1f2937',
                fontWeight: index === currentLessonIndex ? '600' : 'normal',
                transition: 'all 0.2s',
                borderLeft: index === currentLessonIndex ? '4px solid #4f46e5' : 'none',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <div style={{
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                backgroundColor: index === currentLessonIndex ? '#4f46e5' : '#e5e7eb',
                color: index === currentLessonIndex ? 'white' : '#6b7280',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '12px',
                flexShrink: 0
              }}>
                {index + 1}
              </div>
              <span style={{
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}>
                {lesson.title || lesson.lesson_name}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default CourseLearnPage;