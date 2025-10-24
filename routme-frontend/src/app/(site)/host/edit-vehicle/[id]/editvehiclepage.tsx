'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { toast, Toaster } from 'react-hot-toast';
import vehicleApi from '@/lib/vehicleapi';

interface Vehicle {
    brand: string;
    model: string;
    year: number;
    color: string;
    pricePerDay: number;
}

export default function EditVehiclePage({ id }: { id: string }) {
  const router = useRouter();

  const [form, setForm] = useState<Vehicle>({
    brand: '',
    model: '',
    year: new Date().getFullYear(),
    color: '',
    pricePerDay: 0,
  });

  const [initialForm, setInitialForm] = useState<Vehicle | null>(null); // 🆕 İlk gelen form
  const [editableFields, setEditableFields] = useState<{ [key: string]: boolean }>({});

  useEffect(() => {
    const fetchVehicle = async () => {
      try {
        const res = await vehicleApi.get(`/vehicles/${id}`, { withCredentials: true });
        const vehicle = res.data;
        const vehicleData = {
          brand: vehicle.brand,
          model: vehicle.model,
          year: vehicle.year,
          color: vehicle.color,
          pricePerDay: vehicle.pricePerDay,
        };
        setForm(vehicleData);
        setInitialForm(vehicleData);
      } catch (error) {
        toast.error(error as string);
      }
    };

    fetchVehicle();
  }, [id]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const toggleEdit = (field: string) => {
    setEditableFields(prev => ({
      ...prev,
      [field]: !prev[field],
    }));
  };

  const handleSave = async (field: string) => {
    if (!initialForm) return;

    const originalValue = initialForm[field as keyof Vehicle];
    const currentValue = form[field as keyof Vehicle];

    // 🛑 Eğer değişiklik yapılmadıysa PATCH atma:
    if (originalValue === currentValue || String(originalValue) === String(currentValue)) {
      toast.error('Değişiklik yapılmadı.');
      return;
    }

    try {
      await vehicleApi.patch(`/vehicles/${id}`, {
        [field]: field === 'year' || field === 'pricePerDay'
          ? Number(form[field as keyof Vehicle])
          : form[field as keyof Vehicle],
      }, { withCredentials: true });

      setEditableFields(prev => ({
        ...prev,
        [field]: false,
      }));

      // Başarılı kayıt sonrası initialForm'u güncelle
      setInitialForm(prev => ({
        ...(prev as Vehicle),
        [field]: form[field as keyof Vehicle],
      }));

      toast.success('Başarıyla kaydedildi!');
      router.push('/host/dashboard');
    } catch (error) {
      console.error(error);
      toast.error('Kaydederken bir hata oluştu.');
    }
  };

  return (
    <div className="p-8">
      <Toaster position="top-right" /> {/* ✅ Toast notification'ları göstermek için */}

      <h1 className="text-2xl font-bold mb-6">🚗 Araç Bilgilerini Düzenle</h1>

      <form className="grid grid-cols-1 gap-4 max-w-md mx-auto">
        {['brand', 'model', 'year', 'color', 'pricePerDay'].map((field) => (
          <div key={field} className="flex flex-col gap-2">
            <label className="font-semibold capitalize">{field}</label>
            <input
              name={field}
              value={String(form[field as keyof Vehicle])}
              onChange={handleChange}
              readOnly={!editableFields[field]}
              className={`p-3 border rounded ${editableFields[field] ? 'bg-white' : 'bg-gray-100'}`}
            />
            <button
              type="button"
              onClick={() => editableFields[field] ? handleSave(field) : toggleEdit(field)}
              className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 transition-colors"
            >
              {editableFields[field] ? 'Kaydet' : 'Düzenle'}
            </button>
          </div>
        ))}
      </form>
    </div>
  );
}