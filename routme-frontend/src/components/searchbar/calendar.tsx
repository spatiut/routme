'use client';
import { useState, useEffect } from 'react';

const daysOfWeek = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

type Props = {
  onDateSelect: (date: Date) => void;
  value?: Date;
};

export default function Calendar({ onDateSelect, value }: Props) {
  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [selectedDate, setSelectedDate] = useState<Date | null>(value || null);

  useEffect(() => {
    if (value) setSelectedDate(value);
  }, [value]);

  function getDaysInMonth(year: number, month: number): Date[] {
    const date = new Date(year, month, 1);
    const days: Date[] = [];
    while (date.getMonth() === month) {
      days.push(new Date(date));
      date.setDate(date.getDate() + 1);
    }
    return days;
  }

  const days = getDaysInMonth(currentYear, currentMonth);
  const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();
  const offset = firstDayIndex === 0 ? 6 : firstDayIndex - 1;

  const isPast = (day: Date) => {
    const midnight = new Date(day);
    midnight.setHours(0, 0, 0, 0);
    const todayMidnight = new Date();
    todayMidnight.setHours(0, 0, 0, 0);
    return midnight.getTime() < todayMidnight.getTime();
  };

  const handleDayClick = (day: Date) => {
    if (isPast(day)) return;
    setSelectedDate(day);
    onDateSelect(day);
  };

  return (
    <div className="bg-white p-4 rounded-2xl shadow max-w-md w-full">
      {/* Ay/Yıl Geçişi */}
      <div className="flex justify-between items-center mb-4">
        <button
          type="button"
          onClick={() =>
            currentMonth === 0
              ? (setCurrentMonth(11), setCurrentYear(currentYear - 1))
              : setCurrentMonth(currentMonth - 1)
          }
        >
          &larr;
        </button>
        <span className="font-semibold text-lg">
          {new Date(currentYear, currentMonth).toLocaleString('tr-TR', {
            month: 'long',
            year: 'numeric',
          })}
        </span>
        <button
          type="button"
          onClick={() =>
            currentMonth === 11
              ? (setCurrentMonth(0), setCurrentYear(currentYear + 1))
              : setCurrentMonth(currentMonth + 1)
          }
        >
          &rarr;
        </button>
      </div>

      {/* Gün Başlıkları */}
      <div className="grid grid-cols-7 text-center text-sm text-gray-500 mb-2">
        {daysOfWeek.map((day) => (
          <div key={day}>{day}</div>
        ))}
      </div>

      {/* Günler */}
      <div className="grid grid-cols-7 gap-1 text-center">
        {Array(offset)
          .fill(null)
          .map((_, i) => <div key={`empty-${i}`} />)}

        {days.map((day) => {
          const isDisabled = isPast(day);
          const isSelected =
            selectedDate?.toDateString() === day.toDateString();

          return (
            <button
              key={day.toISOString()}
              onClick={() => handleDayClick(day)}
              disabled={isDisabled}
              className={`rounded-lg p-2 text-sm transition ${
                isDisabled
                  ? 'text-gray-400 cursor-not-allowed opacity-40'
                  : 'hover:bg-indigo-100'
              } ${isSelected && !isDisabled ? 'bg-indigo-600 text-white' : ''}`}
            >
              {day.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}

