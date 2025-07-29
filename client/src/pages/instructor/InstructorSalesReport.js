import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';

const InstructorSalesReport = () => {
  const { user } = useAuth();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // เก็บเดือนที่เลือก (รูปแบบ YYYY-MM)
  const [selectedMonth, setSelectedMonth] = useState('');

  useEffect(() => {
    const fetchReport = async () => {
      if (!user || !user.token) {
        setError('ບໍ່ພົບຂໍ້ມູນອາຈານທີ່ເຂົ້າລະບົບ');
        setLoading(false);
        return;
      }

      const instructorId = Number(user.id);
      if (isNaN(instructorId) || instructorId <= 0) {
        setError('ລະຫັດອາຈານບໍ່ຖືກຕ້ອງ');
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const url = new URL(`http://localhost:4000/api/reports/instructor-sales/${instructorId}`);
        if (selectedMonth) {
          url.searchParams.append('month', selectedMonth);
        }

        const response = await fetch(url.toString(), {
          headers: {
            Authorization: `Bearer ${user.token}`,
            'Content-Type': 'application/json',
          },
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || 'ເກີດຂໍ້ຜິດພາດໃນການໂຫຼດລາຍງານ');
        }

        const data = await response.json();
        setReport(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchReport();
  }, [user, selectedMonth]);

  const handleMonthChange = (e) => {
    setSelectedMonth(e.target.value);
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <h1 className="text-3xl font-extrabold mb-6 text-gray-800 border-b border-gray-300 pb-2 text-center">
        ລາຍງານການຂາຍຂອງທ່ານ
      </h1>

      {/* ตัวเลือกเดือน */}
      <div className="mb-6 flex justify-center items-center gap-4">
        <label htmlFor="month" className="font-semibold text-gray-700">ເລືອກເດືອນ:</label>
        <input
          type="month"
          id="month"
          name="month"
          value={selectedMonth}
          onChange={handleMonthChange}
          className="border border-gray-300 rounded px-3 py-1"
          max={new Date().toISOString().slice(0, 7)} // ห้ามเลือกเดือนเกินปัจจุบัน
        />
        <button
          onClick={() => setSelectedMonth('')}
          className="ml-2 px-3 py-1 bg-gray-300 rounded hover:bg-gray-400"
          title="ล้างการเลือกเดือน"
        >
          ລ້າງ
        </button>
      </div>

      {/* Loading */}
      {loading && (
        <div className="text-center p-6">
          <p className="text-lg animate-pulse">ກຳລັງໂຫຼດລາຍງານການຂາຍ...</p>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="text-center p-6 text-red-600">
          <p>ເກີດຂໍ້ຜິດພາດ: {error}</p>
        </div>
      )}

      {/* รายได้รวม */}
      {!loading && !error && report && (
        <div className="mb-8 bg-gradient-to-r from-green-400 to-blue-500 text-white rounded-lg shadow-lg p-6 flex items-center justify-between">
          <span className="text-lg font-semibold tracking-wide">ລາຍໄດ້ລວມ</span>
          <span className="text-4xl font-extrabold drop-shadow-lg">
            {report.totalRevenue.toLocaleString()} ກີບ
          </span>
        </div>
      )}

      {/* ตารางรายงาน */}
      {!loading && !error && report && (
        <div className="overflow-x-auto rounded-lg shadow-md border border-gray-200">
          <table className="min-w-full bg-white rounded-lg">
            <thead>
              <tr className="bg-gray-100 border-b border-gray-300 text-gray-700">
                <th className="px-6 py-3 text-left text-sm font-semibold">ຊື່ຄອສ</th>
                <th className="px-6 py-3 text-center text-sm font-semibold">ລາຄາ</th>
                <th className="px-6 py-3 text-center text-sm font-semibold">ຈຳນວນທີ່ຂາຍໄດ້</th>
                <th className="px-6 py-3 text-center text-sm font-semibold">ລາຍໄດ້ລວມ</th>
                <th className="px-6 py-3 text-center text-sm font-semibold">ການຂາຍລ່າສຸດ</th>
              </tr>
            </thead>
            <tbody>
              {report.courses.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-6 text-gray-500 italic">
                    ບໍ່ພົບຂໍ້ມູນການຂາຍໃນເດືອນນີ້
                  </td>
                </tr>
              ) : (
                report.courses.map((course) => (
                  <tr
                    key={course.course_id}
                    className="border-b border-gray-200 hover:bg-gray-50 transition-colors duration-150"
                  >
                    <td className="px-6 py-4 whitespace-nowrap text-gray-900 font-medium">{course.course_name}</td>
                    <td className="px-6 py-4 text-center text-gray-700">{course.course_price.toLocaleString()} ກີບ</td>
                    <td className="px-6 py-4 text-center text-gray-700">{course.sales_count.toLocaleString()}</td>
                    <td className="px-6 py-4 text-center text-green-600 font-semibold">{course.total_revenue.toLocaleString()} ກີບ</td>
                    <td className="px-6 py-4 text-center text-gray-600">
                      {course.latest_sale ? new Date(course.latest_sale).toLocaleString() : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default InstructorSalesReport;
