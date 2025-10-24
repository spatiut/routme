
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';

const daysOfWeek = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

// TAKVİM BİLEŞENİ
export function Calendar({ onDateSelect, value }: { onDateSelect: (date: Date) => void, value?: Date }) {
  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [selectedDate, setSelectedDate] = useState(value || null);

  useEffect(() => {
    if (value) setSelectedDate(value);
  }, [value]);

  const getDaysInMonth = (year: number, month: number) => {
    const date = new Date(year, month, 1);
    const days = [];
    while (date.getMonth() === month) {
      days.push(new Date(date));
      date.setDate(date.getDate() + 1);
    }
    return days;
  };

  const days = getDaysInMonth(currentYear, currentMonth);
  const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();
  const offset = firstDayIndex === 0 ? 6 : firstDayIndex - 1;

  const isPast = (day: Date) => {
    const d = new Date(day);
    d.setHours(0, 0, 0, 0);
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return d.getTime() < now.getTime();
  };

  const handleDayClick = (day: Date) => {
    if (isPast(day)) return;
    setSelectedDate(day);
    onDateSelect(day);
  };

  return (
    <View style={styles.calendarContainer}>
      {/* Ay/Yıl Başlık */}
      <View style={styles.headerRow}>
        <TouchableOpacity
          onPress={() =>
            currentMonth === 0
              ? (setCurrentMonth(11), setCurrentYear(currentYear - 1))
              : setCurrentMonth(currentMonth - 1)
          }
        >
          <Text style={styles.navText}>{'<'}</Text>
        </TouchableOpacity>

        <Text style={styles.headerText}>
          {new Date(currentYear, currentMonth).toLocaleString('tr-TR', {
            month: 'long',
            year: 'numeric',
          })}
        </Text>

        <TouchableOpacity
          onPress={() =>
            currentMonth === 11
              ? (setCurrentMonth(0), setCurrentYear(currentYear + 1))
              : setCurrentMonth(currentMonth + 1)
          }
        >
          <Text style={styles.navText}>{'>'}</Text>
        </TouchableOpacity>
      </View>

      {/* Gün Başlıkları */}
      <View style={styles.weekRow}>
        {daysOfWeek.map((day) => (
          <Text key={day} style={styles.weekText}>{day}</Text>
        ))}
      </View>

      {/* Günler */}
      <View style={styles.daysGrid}>
        {Array(offset).fill(null).map((_, i) => (
          <View key={`empty-${i}`} style={styles.dayCell} />
        ))}

        {days.map((day) => {
          const disabled = isPast(day);
          const selected = selectedDate?.toDateString() === day.toDateString();

          return (
            <TouchableOpacity
              key={day.toISOString()}
              onPress={() => handleDayClick(day)}
              disabled={disabled}
              style={[styles.dayCell,
                disabled && styles.disabledDay,
                selected && styles.selectedDay]}
            >
              <Text
                style={[styles.dayText,
                  disabled && styles.disabledText,
                  selected && styles.selectedText]}
              >
                {day.getDate()}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

// SAAT SEÇİCİ BİLEŞENİ
export function TimePicker({ selectedDate, value, onTimeSelect }: { selectedDate: Date, value: string, onTimeSelect: (time: string) => void }) {
  const [timeOptions, setTimeOptions] = useState<string[]>([]);
  const [selectedTime, setSelectedTime] = useState(value ?? null);

  const generateTimeSlots = (startHour = 0) => {
    const times: string[] = [];
    for (let h = startHour; h < 24; h++) {
      times.push(`${h.toString().padStart(2, '0')}:00`);
      times.push(`${h.toString().padStart(2, '0')}:30`);
    }
    return times;
  };

  useEffect(() => {
    const referenceDate = selectedDate ?? new Date();
    const now = new Date();

    const isToday =
      referenceDate.getDate() === now.getDate() &&
      referenceDate.getMonth() === now.getMonth() &&
      referenceDate.getFullYear() === now.getFullYear();

    let startHour = 0;
    if (isToday) {
      const minutes = now.getMinutes();
      let nextHour = now.getHours() + (minutes >= 30 ? 2 : 1);
      startHour = nextHour;
    }

    setTimeOptions(generateTimeSlots(startHour));
    setSelectedTime(value ?? null);
  }, [selectedDate, value]);

  return (
    <ScrollView style={styles.timeList}>
      {timeOptions.map((time) => (
        <TouchableOpacity
          key={time}
          onPress={() => {
            setSelectedTime(time);
            onTimeSelect(time);
          }}
          style={[styles.timeOption,
            selectedTime === time && styles.timeSelected]}
        >
          <Text style={selectedTime === time ? styles.selectedText : styles.timeText}>
            {time}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

// STİLLER
const styles = StyleSheet.create({
  calendarContainer: {
    padding: 16,
    backgroundColor: 'white',
    borderRadius: 16,
    elevation: 4,
    marginBottom: 16,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  navText: {
    fontSize: 20,
    fontWeight: '600',
  },
  headerText: {
    fontSize: 18,
    fontWeight: 'bold',
    textTransform: 'capitalize',
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 4,
  },
  weekText: {
    fontSize: 12,
    color: '#888',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
  },
  dayCell: {
    width: '14.28%',
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 2,
    borderRadius: 8,
  },
  dayText: {
    fontSize: 14,
  },
  disabledDay: {
    opacity: 0.3,
  },
  disabledText: {
    color: '#aaa',
  },
  selectedDay: {
    backgroundColor: '#4f46e5',
  },
  selectedText: {
    color: 'white',
    fontWeight: 'bold',
  },
  timeList: {
    maxHeight: 250,
  },
  timeOption: {
    backgroundColor: '#fff',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginVertical: 4,
    marginHorizontal: 8,
    elevation: 1,
  },
  timeSelected: {
    backgroundColor: '#4f46e5',
  },
  timeText: {
    fontSize: 16,
    color: '#333',
    textAlign: 'center',
  },
});