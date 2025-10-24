// layout.tsx (SERVER)
import { cookies } from 'next/headers';
import axios from 'axios';
import RenterClientLayout from './renterclientlayout';

export default async function RenterLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const cookieString = cookieStore.getAll().map(c => `${c.name}=${c.value}`).join('; ');

  let renterProfile = null;
  try {
    const res = await axios.get(`${process.env.API_URL}/auth/renter-profile/me`, {
      headers: {
        Cookie: cookieString,
      },
      withCredentials: true,
    });
    renterProfile = res.data.data;
  } catch (err) {
    console.error('Renter profili alınamadı:', err);
  }

  return <RenterClientLayout renterProfile={renterProfile}>{children}</RenterClientLayout>;
}
