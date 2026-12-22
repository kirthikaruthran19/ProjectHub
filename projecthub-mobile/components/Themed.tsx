import React from 'react';

import {
  Text as RNText,
  View as RNView,
  useColorScheme,
} from 'react-native';

import type {
  TextProps as RNTextProps,
  ViewProps as RNViewProps,
} from 'react-native';

export interface TextProps extends RNTextProps {
  lightColor?: string;
  darkColor?: string;
}

export interface ViewProps extends RNViewProps {
  lightColor?: string;
  darkColor?: string;
}

export function Text({
  style,
  lightColor,
  darkColor,
  ...props
}: TextProps) {
  const colorScheme = useColorScheme();

  const color =
    colorScheme === 'dark'
      ? darkColor
      : lightColor;

  return (
    <RNText
      {...props}
      style={[
        color ? { color } : undefined,
        style,
      ]}
    />
  );
}

export function View({
  style,
  lightColor,
  darkColor,
  ...props
}: ViewProps) {
  const colorScheme = useColorScheme();

  const backgroundColor =
    colorScheme === 'dark'
      ? darkColor
      : lightColor;

  return (
    <RNView
      {...props}
      style={[
        backgroundColor ? { backgroundColor } : undefined,
        style,
      ]}
    />
  );
}