'use client';

import { useEffect, useState } from 'react';
import PhoneForm from '@/components/become-forms/phone-form';
import AddressForm from '@/components/become-forms/address-form';
import ProfilePhotoForm from '@/components/become-forms/renter-profile-photo-form';
import LicenseForm from '@/components/become-forms/licence-form';
import api from '@/lib/api';
import AccordionItem from '@/components/accordionitem';

type StepKey = 'phone' | 'address' | 'license' | 'photo';

type FormStatus = {
  phone: boolean;
  address: boolean;
  renterProfilePhoto: boolean;
  licenseStatus: 'pending' | 'approved' | 'rejected' | null;
};

export default function BecomeRenterPage() {
  const [formStatus, setFormStatus] = useState<FormStatus | null>(null);
  const [activeStep, setActiveStep] = useState<StepKey | null>(null);
  const isLicensePending = formStatus?.licenseStatus === 'pending';
  const isLicenseApproved = formStatus?.licenseStatus === 'approved';
  const licenseLocked = !formStatus?.address || (formStatus?.licenseStatus === 'rejected' ? false : formStatus?.licenseStatus === 'approved');
  const isComplete =
    formStatus?.phone &&
    formStatus?.address &&
    formStatus?.licenseStatus === 'approved' &&
    formStatus?.renterProfilePhoto;

  const fetchFormStatus = async () => {
    try {
      const res = await api.get('/user-profile/form-status', { withCredentials: true });
      setFormStatus(res.data);
    } catch (err) {
      console.error('Form durumu alınamadı:', err);
    }
  };

  useEffect(() => {
    fetchFormStatus();
  }, []);

  useEffect(() => {
    if (!formStatus) return;
  
    if (!formStatus.phone) setActiveStep('phone');
    else if (!formStatus.address) setActiveStep('address');
    else if (formStatus.licenseStatus !== 'approved') setActiveStep('license');
    else if (!formStatus.renterProfilePhoto) setActiveStep('photo');
    else setActiveStep(null);
  }, [formStatus]);

  if (!formStatus) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Kiracı Başvurusu Yükleniyor</h3>
          <p className="text-gray-600">Lütfen bekleyin...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-md text-sm text-gray-800">
        <p className="font-semibold text-indigo-700">
          İlk arabanızı kiralamaya sadece 4 adım uzaklıktasınız!
        </p>
        <p className="mt-1">
          Güvenli, kolay ve hızlı başvuru süreciyle dakikalar içinde Styate'e katılabilirsiniz.
        </p>
      </div>

      {isComplete ? (
        <div className="text-center p-8 my-12 border border-green-200 rounded-md bg-green-50 text-green-800">
          <h2 className="text-2xl font-bold mb-2">🎉 Tebrikler!</h2>
          <p>Başvurunuz başarıyla tamamlandı. Artık araç kiralayabilirsiniz.</p>
        </div>
      ) : (
        <div className="max-w-2xl mx-auto mt-12 mb-12 space-y-4">
          <AccordionItem
            title="Telefon Bilgisi"
            locked={formStatus.phone}
            open={activeStep === 'phone'}
            completed={formStatus.phone}
            onToggle={() => setActiveStep('phone')}
          >
            <PhoneForm locked={formStatus.phone} onSuccess={fetchFormStatus} />
          </AccordionItem>

          <AccordionItem
            title="Adres Bilgisi"
            locked={formStatus.address || !formStatus.phone}
            open={activeStep === 'address'}
            completed={formStatus.address}
            onToggle={() => setActiveStep('address')}
          >
            <AddressForm locked={formStatus.address} onSuccess={fetchFormStatus} />
          </AccordionItem>

          <AccordionItem
            title="Ehliyet Belgeleri"
            locked={licenseLocked}
            completed={formStatus.licenseStatus === 'approved'}
            pending={formStatus.licenseStatus === 'pending'}
            open={activeStep === 'license'}
            onToggle={() => setActiveStep('license')}
          >
            <LicenseForm
              locked={licenseLocked}
              pending={formStatus.licenseStatus === 'pending'}
              onSuccess={fetchFormStatus}
            />
          </AccordionItem>

          <AccordionItem
            title="Profil Fotoğrafı"
            locked={formStatus.renterProfilePhoto || !isLicenseApproved}
            open={activeStep === 'photo'}
            completed={formStatus.renterProfilePhoto}
            onToggle={() => setActiveStep('photo')}
          >
            <ProfilePhotoForm locked={formStatus.renterProfilePhoto} onSuccess={fetchFormStatus} />
          </AccordionItem>
        </div>
      )}
    </>
  );
}