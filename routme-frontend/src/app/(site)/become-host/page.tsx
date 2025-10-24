'use client';

import { useEffect, useState } from 'react';
import PhoneForm from '@/components/become-forms/phone-form';
import AddressForm from '@/components/become-forms/address-form';
import HostProfileForm from '@/components/become-forms/host-profile-form';
import BankInfoForm from '@/components/become-forms/bank-info-form';
import IdentityForm from '@/components/become-forms/identity-form';
import api from '@/lib/api';
import AccordionItem from '@/components/accordionitem';

type StepKey = 'phone' | 'address' | 'identity' | 'profile' | 'bank';

type FormStatus = {
  phone: boolean;
  address: boolean;
  hostProfileInfo: boolean;
  hostProfilePhoto: boolean;
  bankInfo: boolean;
  identityStatus: 'pending' | 'approved' | 'rejected' | null;
};

export default function BecomeHostPage() {
  const [formStatus, setFormStatus] = useState<FormStatus | null>(null);
  const [activeStep, setActiveStep] = useState<StepKey | null>(null);

  const isIdentityPending = formStatus?.identityStatus === 'pending';
  const isIdentityApproved = formStatus?.identityStatus === 'approved';
  const isIdentityRejected = formStatus?.identityStatus === 'rejected';
  const identityLocked = !formStatus?.address || (formStatus?.identityStatus === 'rejected' ? false : formStatus?.identityStatus === 'approved');
  const isComplete =
    formStatus?.phone &&
    formStatus?.address &&
    formStatus?.identityStatus === 'approved' &&
    formStatus?.hostProfileInfo &&
    formStatus?.bankInfo;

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
    else if (formStatus.identityStatus !== 'approved') setActiveStep('identity');
    else if (!formStatus.hostProfileInfo) setActiveStep('profile');
    else if (!formStatus.bankInfo) setActiveStep('bank');
    else setActiveStep(null);
  }, [formStatus]);

  if (!formStatus) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Host Başvurusu Yükleniyor</h3>
          <p className="text-gray-600">Lütfen bekleyin...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Üst bilgi kutusu */}
      <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-md text-sm text-gray-800">
        <p className="font-semibold text-indigo-700">
          Aracınızı kiraya vermeye sadece birkaç adım kaldı!
        </p>
        <p className="mt-1">
          Gerekli bilgileri tamamlayarak Styate'te güvenle ev sahibi olmaya başlayabilirsiniz.
        </p>
      </div>

      {/* 🎉 Tebrikler kutusu */}
      {isComplete ? (
        <div className="text-center p-8 mt-12 border border-green-200 rounded-md bg-green-50 text-green-800">
          <h2 className="text-2xl font-bold mb-2">🎉 Tebrikler!</h2>
          <p>Başvurunuz başarıyla tamamlandı. Artık araçlarınızı kiraya verebilirsiniz.</p>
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
            title="Kimlik Belgeleri"
            locked={identityLocked}
            completed={isIdentityApproved}
            pending={isIdentityPending}
            open={activeStep === 'identity' || isIdentityPending}
            onToggle={() => setActiveStep('identity')}
          >
            <IdentityForm
              locked={!formStatus.address || isIdentityPending}
              pending={isIdentityPending}
              rejected={isIdentityRejected}
              onSuccess={fetchFormStatus}
            />
          </AccordionItem>

          <AccordionItem
            title="Host Profil Bilgisi"
            locked={formStatus.hostProfileInfo || !isIdentityApproved}
            open={activeStep === 'profile'}
            completed={formStatus.hostProfileInfo}
            onToggle={() => setActiveStep('profile')}
          >
            <HostProfileForm locked={formStatus.hostProfileInfo} onSuccess={fetchFormStatus} />
          </AccordionItem>

          <AccordionItem
            title="Banka Bilgileri"
            locked={formStatus.bankInfo || !formStatus.hostProfileInfo}
            open={activeStep === 'bank'}
            completed={formStatus.bankInfo}
            onToggle={() => setActiveStep('bank')}
          >
            <BankInfoForm locked={formStatus.bankInfo} onSuccess={() => console.log('✅ Başvuru tamamlandı.')} />
          </AccordionItem>
        </div>
      )}
    </>
  );
}