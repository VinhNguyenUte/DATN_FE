import React from 'react';
import { Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface CategoryIconProps {
  icon?: string | null;
  size?: number;
  color?: string;
  fallback?: string;
}

const IONICON_NAME_REGEX = /^[a-z0-9-]+$/;

export const CategoryIcon: React.FC<CategoryIconProps> = ({
  icon,
  size = 20,
  color = '#f59e0b',
  fallback = 'pricetag-outline',
}) => {
  const trimmed = icon?.trim();
  if (!trimmed) {
    return <Ionicons name={fallback as any} size={size} color={color} />;
  }

  // Nếu là tên icon hợp lệ của Ionicons (chỉ gồm chữ thường, số, dấu gạch ngang)
  if (IONICON_NAME_REGEX.test(trimmed)) {
    return <Ionicons name={trimmed as any} size={size} color={color} />;
  }

  // Nếu là Emoji (vd: "🍜", "💰", "🚗") thì render bằng Text thay vì Ionicons để tránh WARN trên Web/Mobile
  return (
    <Text style={{ fontSize: size, lineHeight: size + 4, textAlign: 'center' }}>
      {trimmed}
    </Text>
  );
};
