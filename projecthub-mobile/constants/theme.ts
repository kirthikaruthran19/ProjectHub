import Colors from './Colors';

const Theme = {
  colors: Colors.royal,

  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 40,
  },

  radius: {
    sm: 8,
    md: 12,
    lg: 18,
    xl: 24,
    full: 999,
  },

  typography: {
    small: 12,
    body: 14,
    subtitle: 16,
    heading: 22,
    title: 28,
    display: 34,
  },

  shadow: {
    card: {
      shadowColor: '#172544',
      shadowOffset: {
        width: 0,
        height: 5,
      },
      shadowOpacity: 0.08,
      shadowRadius: 12,
      elevation: 4,
    },
  },
};

export default Theme;