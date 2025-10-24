'use client';
import { useEffect, useState } from 'react';

type Props = {
  selectedDate?: Date | null;
  value?: string; // yeni prop: dışarıdan seçili saat alınabilir
  onTimeSelect: (time: string) => void;
};

export default function TimePicker({ selectedDate, value, onTimeSelect }: Props) {
  const [timeOptions, setTimeOptions] = useState<string[]>([]);
  const [selectedTime, setSelectedTime] = useState<string | null>(value ?? null);

  function generateTimeSlots(startHour: number = 0): string[] {
    const times: string[] = [];
    for (let h = startHour; h < 24; h++) {
      times.push(`${h.toString().padStart(2, '0')}:00`);
      times.push(`${h.toString().padStart(2, '0')}:30`);
    }
    return times;
  }

  useEffect(() => {
    const referenceDate = selectedDate ?? new Date();
    const now = new Date();

    const isToday =
      referenceDate.getDate() === now.getDate() &&
      referenceDate.getMonth() === now.getMonth() &&
      referenceDate.getFullYear() === now.getFullYear();

    let startHour = 0;

    if (isToday) {
      const currentMinutes = now.getMinutes();
      let roundedHour = now.getHours() + 1;

      if (currentMinutes >= 30) {
        roundedHour += 1;
      }

      startHour = roundedHour;
    }

    const slots = generateTimeSlots(startHour);
    setTimeOptions(slots);
    setSelectedTime(value ?? null);
  }, [selectedDate, value]);

  return (
    <div className="flex flex-col max-h-[250px] overflow-y-auto">
      {timeOptions.map((time) => (
        <button
          key={time}
          onClick={() => {
            setSelectedTime(time);
            onTimeSelect(time);
          }}
          className={`text-center w-full px-4 py-2 mt-1 rounded-md shadow ${
            time === selectedTime ? 'bg-indigo-600 text-white' : 'bg-white hover:bg-indigo-100'
          }`}
        >
          {time}
        </button>
      ))}
    </div>
  );
}


