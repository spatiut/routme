import React from 'react';
import { View, TouchableOpacity, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface CheckboxProps {
  value: boolean;
  onValueChange: (value: boolean) => void;
  error?: string;
  disabled?: boolean;
}

const Checkbox: React.FC<CheckboxProps> = ({
  value,
  onValueChange,
  error,
  disabled = false,
}) => {
  return (
    <View style={styles.container}>
      <TouchableOpacity
        onPress={() => !disabled && onValueChange(!value)}
        style={[
          styles.checkbox,
          value && styles.checked,
          error && styles.error,
          disabled && styles.disabled,
        ]}
        disabled={disabled}
      >
        {value && (
          <Ionicons name="checkmark" size={16} color="white" />
        )}
      </TouchableOpacity>
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'column',
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checked: {
    backgroundColor: '#4F46E5',
    borderColor: '#4F46E5',
  },
  error: {
    borderColor: '#DC2626',
  },
  disabled: {
    opacity: 0.5,
  },
  errorText: {
    color: '#DC2626',
    fontSize: 12,
    marginTop: 4,
  },
});

export default Checkbox; 