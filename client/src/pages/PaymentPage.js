
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { loadStripe } from '@stripe/stripe-js';
import { Elements } from '@stripe/react-stripe-js';
import PaymentForm from './PaymentForm';
import { useAuth } from '../context/AuthContext';

const stripePromise = loadStripe('pk_test_51QeHn3JHCf0lE6qqMCJiwVdcTNoFewxXC42ENeepcNc3aJOzwRJ5OfTkCZHbFC1gStNeX0QT9qjlLBaZwBqtwDh600pmXbYHuB');

const PaymentPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const token = user?.token;

  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // ✅ ไม่มี token → ไปหน้า login
    if (!token) {
      navigate('/login');
      return;
    }

    // ✅ ถ้าเป็น admin → ไปหน้าโฮม
    if (user?.role === 'admin' || user?.role === 'instructor') {
    navigate('/');
      return;
    }

    const fetchCourse = async () => {
      try {
        const res = await fetch(`http://localhost:4000/api/courses/${id}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!res.ok) throw new Error('Unauthorized');

        const data = await res.json();
        setCourse(data);
      } catch (error) {
        console.error('Fetch error:', error);
        navigate('/login'); // fallback กรณี token หมดอายุ
      } finally {
        setLoading(false);
      }
    };

    fetchCourse();
  }, [id, navigate, token, user]);

  if (loading) return <p className="text-center mt-10">ກຳລັງໂຫຼດຂໍ້ມູນ...</p>;

  return (
    <div className="max-w-xl mx-auto px-6 py-12">
      <h1 className="text-2xl font-bold mb-4 text-gray-800">{course.title}</h1>
      <p className="text-lg text-gray-600 mb-6">ລາຄາ: ₭{course.price}</p>

      <Elements stripe={stripePromise}>
        <PaymentForm amount={course.price} courseId={id} />
      </Elements>
    </div>
  );
};

export default PaymentPage;
