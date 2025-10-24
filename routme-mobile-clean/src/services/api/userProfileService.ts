import { apiClient } from '@lib/serviceInstances';

export interface FormStatus {
  phone: boolean;
  address: boolean;
  renterProfilePhoto: boolean;
  hostProfilePhoto: boolean;
  bankInfo: boolean;
  hostProfileInfo: boolean;
  identity: boolean;
  license: boolean;
  licenseStatus: 'pending' | 'approved' | 'rejected' | null;
  identityStatus: 'pending' | 'approved' | 'rejected' | null;
  licenseRejectReason: string | null;
  identityRejectReason: string | null;
}

export const userProfileService = {
  getFormStatus: async (): Promise<FormStatus> => {
    const response = await apiClient.get<FormStatus>('/user-profile/form-status');
    return response;
  },

  updatePhone: async (phoneNumber: string) => {
    const response = await apiClient.patch('/user-profile/update-phone', { phoneNumber });
    return response;
  },

  updateAddress: async (data: {
    country: string;
    city: string;
    district: string;
    fullAddress: string;
    postalCode: string;
  }) => {
    const response = await apiClient.patch('/user-profile/update-address', data);
    return response;
  },

  submitDriverLicense: async (frontImage: string, backImage: string) => {
    const formData = new FormData();
  
    console.log('📸 frontImage base64 length:', frontImage?.length);
    console.log('📸 backImage base64 length:', backImage?.length);
  
    // Base64'ü doğrudan URI formatında kullan
    formData.append('front', {
      uri: `data:image/jpeg;base64,${frontImage}`,
      name: 'front.jpg',
      type: 'image/jpeg',
    } as any);
  
    formData.append('back', {
      uri: `data:image/jpeg;base64,${backImage}`,
      name: 'back.jpg',
      type: 'image/jpeg',
    } as any);
  
    const response = await apiClient.patch('/user-profile/submit-driver-license', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  
    return response;
  },

  submitIdentity: async (frontImage: string, backImage: string) => {
    const formData = new FormData();
  
    formData.append('front', {
      uri: `data:image/jpeg;base64,${frontImage}`,
      name: 'front.jpg',
      type: 'image/jpeg',
    } as any);
  
    formData.append('back', {
      uri: `data:image/jpeg;base64,${backImage}`,
      name: 'back.jpg',
      type: 'image/jpeg',
    } as any);
  
    const response = await apiClient.patch('/user-profile/submit-identity', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  
    return response;
  },

  submitSelfie: async (image: string) => {
    const formData = new FormData();
  
    console.log('📸 selfie base64 length:', image?.length);
  
    formData.append('file', {
      uri: `data:image/jpeg;base64,${image}`,
      name: 'selfie.jpg',
      type: 'image/jpeg',
    } as any);
  
    const response = await apiClient.patch('/user-profile/update-renter-profile-photo', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  
    return response;
  },

  updatePayment: async (data: {
    bankAccountName: string;
    bankAccountIban: string;
  }) => {
    const response = await apiClient.patch('/user-profile/update-bank-info', data);
    return response;
  },

  updateHostProfile: async (hostName: string, profilePhoto: string) => {
    const formData = new FormData();
  
    formData.append('hostName', hostName);
  
    formData.append('profilePhoto', {
      uri: `data:image/jpeg;base64,${profilePhoto}`,
      type: 'image/jpeg',
      name: 'profile.jpg',
    } as any);
  
    const response = await apiClient.patch('/user-profile/update-host-profile-basic-info', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  
    return response;
  },
}; 