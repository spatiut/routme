'use client';

import { useRouter, useParams, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import adminApi from '@/lib/adminapi';

export default function LicenseApprovePage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const userId = params.userId;

  const showDateOfBirth = searchParams.get('dob') === '1';
  const showGender = searchParams.get('gender') === '1';

  const [form, setForm] = useState({
    driverLicenseNumber: '',
    nationalIdentityNumber: '',
    driverLicenseIssueDate: '',
    dateOfBirth: '',
    gender: 'male',
  });

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await adminApi.post(`/admin/approve-driver-license/${userId}`, form);
      router.push('/admin/dashboard');
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Onay başarısız.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-lg mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          <div className="px-6 py-4 bg-indigo-600">
            <h2 className="text-xl font-semibold text-white">Ehliyet Doğrulama Formu</h2>
            <p className="mt-1 text-sm text-indigo-100">Kullanıcı ID: {userId}</p>
          </div>

          <div className="p-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label htmlFor="driverLicenseNumber" className="block text-sm font-medium text-gray-700 mb-1">
                  Ehliyet No
                </label>
        <input
          type="text"
                  id="driverLicenseNumber"
          name="driverLicenseNumber"
          placeholder="Ehliyet No"
          value={form.driverLicenseNumber}
          onChange={handleChange}
                  className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
          required
        />
              </div>

              <div>
                <label htmlFor="nationalIdentityNumber" className="block text-sm font-medium text-gray-700 mb-1">
                  TC Kimlik No
                </label>
        <input
          type="text"
                  id="nationalIdentityNumber"
          name="nationalIdentityNumber"
          placeholder="TC Kimlik No"
          value={form.nationalIdentityNumber}
          onChange={handleChange}
                  className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
          required
        />
              </div>

              <div>
                <label htmlFor="driverLicenseIssueDate" className="block text-sm font-medium text-gray-700 mb-1">
                  Ehliyet Veriliş Tarihi
                </label>
        <input
          type="date"
                  id="driverLicenseIssueDate"
          name="driverLicenseIssueDate"
          value={form.driverLicenseIssueDate}
          onChange={handleChange}
                  className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
          required
        />
              </div>

        {showDateOfBirth && (
                <div>
                  <label htmlFor="dateOfBirth" className="block text-sm font-medium text-gray-700 mb-1">
                    Doğum Tarihi
                  </label>
          <input
            type="date"
                    id="dateOfBirth"
            name="dateOfBirth"
            value={form.dateOfBirth}
            onChange={handleChange}
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
            required
          />
                </div>
        )}

        {showGender && (
                <div>
                  <label htmlFor="gender" className="block text-sm font-medium text-gray-700 mb-1">
                    Cinsiyet
                  </label>
          <select
                    id="gender"
            name="gender"
            value={form.gender}
            onChange={handleChange}
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
          >
            <option value="male">Erkek</option>
            <option value="female">Kadın</option>
            <option value="other">Diğer</option>
          </select>
                </div>
        )}

              {error && (
                <div className="rounded-md bg-red-50 p-4">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div className="ml-3">
                      <p className="text-sm font-medium text-red-800">{error}</p>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-4">
                <button
                  type="button"
                  onClick={() => router.back()}
                  className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  Geri Dön
                </button>
        <button
          type="submit"
          disabled={loading}
                  className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
                  {loading ? (
                    <>
                      <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2"></span>
                      Gönderiliyor...
                    </>
                  ) : (
                    'Doğrula'
                  )}
        </button>
              </div>
      </form>
          </div>
        </div>
      </div>
    </div>
  );
}