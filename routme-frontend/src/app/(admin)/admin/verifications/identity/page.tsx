'use client';

import { useEffect, useState } from 'react';
import adminApi from '@/lib/adminapi';
import { useRouter } from 'next/navigation';

type Identity = {
  id: number;
  nationalIdentityPhotoFrontUrl: string;
  nationalIdentityPhotoBackUrl: string;
  user: {
    id: number;
    email: string;
  };
  missingFields: {
    dateOfBirth: boolean;
    gender: boolean;
  };
};

export default function IdentityVerificationsPage() {
  const [identities, setIdentities] = useState<Identity[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const fetchPendingIdentities = async () => {
      try {
        const res = await adminApi.get('/admin/pending-identities');
        setIdentities(res.data.data);
      } catch (err) {
        console.error('❌ Kimlikler alınamadı:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchPendingIdentities();
  }, []);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Kimlik Doğrulamaları</h2>
            <p className="mt-1 text-sm text-gray-500">Bekleyen kimlik doğrulama başvuruları</p>
          </div>
          <button
            onClick={() => router.push('/admin/dashboard')}
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            Geri Dön
          </button>
        </div>

      {identities.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm p-8 text-center">
            <p className="text-gray-500">Bekleyen başvuru bulunmamaktadır.</p>
          </div>
      ) : (
        <div className="grid gap-6">
          {identities.map((identity) => (
              <div key={identity.id} className="bg-white rounded-lg shadow-sm overflow-hidden">
                <div className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-medium text-gray-900">Kullanıcı Bilgileri</h3>
                      <p className="mt-1 text-sm text-gray-500">
                        {identity.user.email} <span className="text-gray-400">(ID: {identity.user.id})</span>
              </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      {identity.missingFields.dateOfBirth && (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                          Doğum Tarihi Eksik
                        </span>
                      )}
                      {identity.missingFields.gender && (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                          Cinsiyet Eksik
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    <div>
                      <p className="text-sm font-medium text-gray-700 mb-2">Kimlik Ön Yüz</p>
                      <div className="relative aspect-[1.6] rounded-lg overflow-hidden border border-gray-200">
                <img
                  src={identity.nationalIdentityPhotoFrontUrl}
                  alt="Kimlik Ön Yüz"
                          className="absolute inset-0 w-full h-full object-cover"
                />
                      </div>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-700 mb-2">Kimlik Arka Yüz</p>
                      <div className="relative aspect-[1.6] rounded-lg overflow-hidden border border-gray-200">
                <img
                  src={identity.nationalIdentityPhotoBackUrl}
                  alt="Kimlik Arka Yüz"
                          className="absolute inset-0 w-full h-full object-cover"
                />
              </div>
                    </div>
                  </div>

                  <div className="flex justify-end">
              <button
                onClick={() => {
                  const { dateOfBirth, gender } = identity.missingFields;
                  const query = `?dob=${dateOfBirth ? 1 : 0}&gender=${gender ? 1 : 0}`;
                  router.push(`/admin/verifications/identity/${identity.user.id}${query}`);
                }}
                      className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                      Doğrulama Yap
              </button>
                  </div>
                </div>
            </div>
          ))}
        </div>
      )}
      </div>
    </div>
  );
}