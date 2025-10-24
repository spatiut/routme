'use client';
import { useRouter } from 'next/navigation';
import { useState , useEffect, useRef} from 'react';
import Calendar from '@/components/searchbar/calendar';
import TimePicker from '@/components/searchbar/timepicker';
import PlaceAutocompleteElement from '@/components/searchbar/placeautocompleteelement';

import {
    todayStrTr,
    twoDaysLaterStrTr,
    defaultTimeTr,
  } from '@/utils/datedefaults';
import toast from 'react-hot-toast';
export default function SearchBar() {
    const router = useRouter();
    //const pickupDateISO = pickupDate? pickupDate.toLocaleDateString('sv-SE'): null; for backend

    const [pickupDate, setPickupDate] = useState<Date | null>(null);
    const [pickupTime, setPickupTime] = useState<string | null>(null);
    const [dropoffDate, setDropoffDate] = useState<Date | null>(null);
    const [dropoffTime, setDropoffTime] = useState<string | null>(null);
    const [showPickupCalendar, setShowPickupCalendar] = useState(false);
    const [showDropoffCalendar, setShowDropoffCalendar] = useState(false);
    const [showPickupTimePicker, setShowPickupTimePicker] = useState(false);
    const [showDropoffTimePicker, setShowDropoffTimePicker] = useState(false);

    const [pickupLocation, setPickupLocation] = useState<{
        address: string;
        latitude: number;
        longitude: number;
        placeId: string | undefined;
        neighborhood: string;
    } | null>(null);


    const calendarPickupRef = useRef<HTMLDivElement>(null);
    const calendarPickupButtonRef = useRef<HTMLInputElement>(null);
    const calendarDropoffRef = useRef<HTMLDivElement>(null);
    const calendarDropoffButtonRef = useRef<HTMLInputElement>(null);
    const timePickerRef = useRef<HTMLDivElement>(null);
    const timePickerInputRef = useRef<HTMLInputElement>(null);
    const timeDropoffRef = useRef<HTMLDivElement>(null);
    const timeDropoffInputRef = useRef<HTMLInputElement>(null);
    
    const handlePickupDateSelect = (date: Date) => {
        console.log(date);
        setPickupDate(date);
        setShowPickupCalendar(false);
    };

    const handleDropoffDateSelect = (date: Date) => {
        console.log(date);
        setDropoffDate(date);
        setShowDropoffCalendar(false);
    };

    const handlePickupTimeSelect = (time: string) => {
        setPickupTime(time);
        setShowPickupTimePicker(false);
        console.log(time);
    };

    const handleDropoffTimeSelect = (time: string) => {
        setDropoffTime(time);
        setShowDropoffTimePicker(false);
        console.log(time);
    };
      


    //DROP OFF GEÇERLİLİK KONTROLÜ
    useEffect(() => {
        if (!pickupDate || !dropoffDate) return;
    
        const pickupStr = pickupDate.toDateString();
        const dropoffStr = dropoffDate.toDateString();
    
        //Dropoff tarihi pickup'tan önceyse
        if (dropoffDate < pickupDate) {
            toast.error('Dropoff tarihi, pickup tarihinden önce olamaz.');
            setDropoffDate(null);
            setDropoffTime(null);
            return;
        }
    
        //Eğer aynı gün ise saat karşılaştır
        if (pickupStr === dropoffStr && pickupTime && dropoffTime) {
        const [pH, pM] = pickupTime.split(':').map(Number);
        const [dH, dM] = dropoffTime.split(':').map(Number);
    
        const pickupMinutes = pH * 60 + pM;
        const dropoffMinutes = dH * 60 + dM;
    
        if (dropoffMinutes <= pickupMinutes) {
            toast.error('Dropoff saati, pickup saatinden sonra olmalıdır.');
            setDropoffTime(null);
        }
        }
    }, [pickupDate, dropoffDate, pickupTime, dropoffTime]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            const target = event.target as Node;
    
            // Pickup Calendar
            if (
                calendarPickupRef.current &&
                !calendarPickupRef.current.contains(target) &&
                calendarPickupButtonRef.current &&
                !calendarPickupButtonRef.current.contains(target)
            ) {
                setShowPickupCalendar(false);
            }
    
            // Dropoff Calendar
            if (
                calendarDropoffRef.current &&
                !calendarDropoffRef.current.contains(target) &&
                calendarDropoffButtonRef.current &&
                !calendarDropoffButtonRef.current.contains(target)
            ) {
                setShowDropoffCalendar(false);
            }
            
            if (
                timePickerRef.current &&
                !timePickerRef.current.contains(target) &&
                timePickerInputRef.current &&
                !timePickerInputRef.current.contains(target)
            ) {
                setShowPickupTimePicker(false);
            }

            if (
                timeDropoffRef.current &&
                !timeDropoffRef.current.contains(target) &&
                timeDropoffInputRef.current &&
                !timeDropoffInputRef.current.contains(target)
            ) {
                setShowDropoffTimePicker(false);
            }
        };
    
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    function handleSearch() {
        if (!pickupLocation || !pickupDate || !pickupTime || !dropoffDate || !dropoffTime) return;
      
        const params = new URLSearchParams({
            address: pickupLocation.address,
            lat: pickupLocation.latitude.toString(),
            lng: pickupLocation.longitude.toString(),
            placeId: pickupLocation.placeId!,
            pickupDate: pickupDate.toLocaleDateString('fr-CA'), // → 2025-05-10 // "2025-04-23"
            pickupTime: pickupTime,
            dropoffDate: dropoffDate.toLocaleDateString('fr-CA'), // → 2025-05-10 // "2025-04-23"
            dropoffTime: dropoffTime,
        });
      
        router.push(`/search?${params.toString()}`);
    }

    useEffect(() => {
        if (pickupLocation) {
          console.log('📍 Seçilen adres:', pickupLocation);
        }
      }, [pickupLocation]);
      
    

    return (
        <div className="flex flex-col lg:flex-row items-start lg:items-center gap-4 rounded-xl px-4 py-3 shadow-md max-w-5xl bg-indigo-50">
                {/* Location Input */}
                <div className="flex flex-col justify-center flex-1 relative overflow-visible z-[9999]">
                    <label className='block text-xs font-semibold text-gray-600 mb-1'>Araba Nereden Alınacak?</label>
                    <PlaceAutocompleteElement onLocationSelect={setPickupLocation} />
                </div>

                {/* Divider */}
                <div className='w-px h-8 bg-gray-300 mx-2 hidden lg:block' />

                {/* Pickup Date */}
                <div className='flex flex-col justify-center flex-1'>
                    <div>
                        <label className='block text-xs font-semibold text-gray-600 mb-1'>Alış Tarihi</label>
                    </div>

                    <div className='flex flex-row gap-4'>
                        <div className='relative inline-block'>
                            <input 
                                className='bg-white flex w-[14ch] px-3 py-1.5 border border-gray-200 rounded-md font-thin text-sm text-black placeholder:text-gray-400 placeholder:text-xs text-center cursor-pointer'
                                readOnly
                                ref={calendarPickupButtonRef}
                                style={{ boxShadow: 'inset 0 2px 8px rgba(0, 0, 0, 0.1)' }}
                                value={
                                    pickupDate
                                        ? new Date(pickupDate).toLocaleDateString('tr-TR')
                                        : todayStrTr
                                }
                                onClick={() => setShowPickupCalendar(!showPickupCalendar)}
                            >
                                    
                            </input>
                            <div 
                                ref={calendarPickupRef}
                                className='z-100 absolute top-full left-0 w-[250px]'
                            >
                                {showPickupCalendar && (
                                    <Calendar 
                                        onDateSelect={handlePickupDateSelect} 
                                        
                                    />
                                )}
                            </div>
                        </div>
                        <div className='relative w-fit'>
                            <input
                                type="text"
                                readOnly
                                onClick={() => setShowPickupTimePicker(!showPickupTimePicker)}
                                ref={timePickerInputRef}
                                style={{ boxShadow: 'inset 0 2px 8px rgba(0, 0, 0, 0.1)' }}
                                value={pickupTime ?? defaultTimeTr}
                                className='bg-white flex w-[8ch] px-3 py-1.5 border border-gray-200 rounded-md text-sm text-black text-center cursor-pointer'
                            />

                            {showPickupTimePicker && (
                                <div ref={timePickerRef} className='absolute top-full left-0 z-50 w-fit bg-white border border-gray-200 rounded-md shadow max-h-[250px] overflow-y-auto'>
                                    <TimePicker
                                        selectedDate={pickupDate}
                                        onTimeSelect={handlePickupTimeSelect}
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Divider */}
                <div className='w-px h-8 bg-gray-300 mx-2 hidden lg:block' />

                {/* Dropoff Date */}
                <div className='flex flex-col'>
                    <div>
                        <label className='block text-xs font-semibold text-gray-600 mb-1'>İade Tarihi</label>
                    </div>
                    
                    <div className='flex flex-row gap-4'>
                        <div className='relative inline-block'>
                            <input 
                                className='bg-white flex w-[14ch] px-3 py-1.5 border border-gray-200 rounded-md text-sm text-black text-center cursor-pointer'
                                readOnly
                                ref={calendarDropoffButtonRef}
                                style={{ boxShadow: 'inset 0 2px 8px rgba(0, 0, 0, 0.1)' }}
                                value={
                                    dropoffDate
                                        ? new Date(dropoffDate).toLocaleDateString('tr-TR')
                                        : twoDaysLaterStrTr
                                }
                                onClick={() => setShowDropoffCalendar(!showDropoffCalendar)}
                            >
                                    
                            </input>
                            <div 
                                ref={calendarDropoffRef}
                                className='z-100 absolute top-full left-0 w-[250px]'
                            >
                                {showDropoffCalendar && (
                                    <Calendar 
                                        onDateSelect={handleDropoffDateSelect} 
                                        
                                    />
                                )}
                            </div>
                        </div>
                        <div className='relative w-fit'>
                            <input
                                type="text"
                                readOnly
                                onClick={() => setShowDropoffTimePicker(prev => !prev)}
                                ref={timeDropoffInputRef}
                                style={{ boxShadow: 'inset 0 2px 8px rgba(0, 0, 0, 0.1)' }}
                                value={dropoffTime ?? defaultTimeTr}
                                className='bg-white flex w-[8ch] px-3 py-1.5 border border-gray-200 rounded-md text-sm text-black text-center cursor-pointer'
                            />

                            {showDropoffTimePicker && (
                                <div ref={timeDropoffRef} className="absolute top-full left-0 z-50 w-fit bg-white border-gray-300 rounded-md shadow max-h-[250px] overflow-y-auto">
                                    <TimePicker
                                        selectedDate={dropoffDate}
                                        onTimeSelect={handleDropoffTimeSelect}
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Search Button */}
                <button 
                    className='ml-auto bg-indigo-600 hover:bg-indigo-700 text-white p-3 rounded-full transition duration-200'
                    onClick={handleSearch}
                    disabled={!pickupLocation || !pickupDate || !pickupTime || !dropoffDate || !dropoffTime}
                >
                    <svg xmlns="http://www.w3.org/2000/svg" width="16px" height="16px" viewBox="0 0 24 24" fill="none">
                        <path d="M15.7955 15.8111L21 21M18 10.5C18 14.6421 14.6421 18 10.5 18C6.35786 18 3 14.6421 3 10.5C3 6.35786 6.35786 3 10.5 3C14.6421 3 18 6.35786 18 10.5Z" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                </button>
            </div>
    );
}
