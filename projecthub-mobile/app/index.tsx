import React, { useEffect, useRef, useState } from 'react';

import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  Animated,
  Easing,
  Platform,
  useWindowDimensions,
} from 'react-native';

import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

export default function SplashScreen() {
  const router = useRouter();
  const { height, width } = useWindowDimensions();
  const [isMounted, setIsMounted] = useState(false);
  const useNativeDriver = Platform.OS !== 'web';

  const logoScale = useRef(new Animated.Value(0.7)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const cardAnim = useRef(new Animated.Value(35)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

  const circleOne = useRef(new Animated.Value(0)).current;
  const circleTwo = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    setIsMounted(true);

    Animated.sequence([
      Animated.parallel([
        Animated.spring(logoScale, {
          toValue: 1,
          tension: 45,
          friction: 7,
          useNativeDriver,
        }),

        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver,
        }),
      ]),

      Animated.spring(cardAnim, {
        toValue: 0,
        tension: 40,
        friction: 8,
        useNativeDriver,
      }),
    ]).start();

    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 2800,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: false,
    }).start();

    const floatingAnimation = (
      value: Animated.Value,
      duration: number,
    ) => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(value, {
            toValue: 1,
            duration,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver,
          }),
          Animated.timing(value, {
            toValue: 0,
            duration,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver,
          }),
        ]),
      ).start();
    };

    floatingAnimation(circleOne, 2800);
    floatingAnimation(circleTwo, 3500);

    const timer = setTimeout(() => {
      router.replace('/(auth)/login' as any);
    }, 3500);

    return () => {
      clearTimeout(timer);
      logoScale.stopAnimation();
      fadeAnim.stopAnimation();
      cardAnim.stopAnimation();
      progressAnim.stopAnimation();
      circleOne.stopAnimation();
      circleTwo.stopAnimation();
    };
  }, []);

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  const circleOneY = circleOne.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -20],
  });

  const circleTwoY = circleTwo.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 18],
  });

  const compact = height < 680;

  // Keep server HTML and the browser's first render identical.
  // Render platform-dependent gradients, blur and animated content only after hydration.
  if (!isMounted) {
    return <View style={styles.ssrFallback} />;
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar
        barStyle="dark-content"
        
      />

      <LinearGradient
        colors={['#F8FAFF', '#EDF4FF', '#F7F9FF']}
        locations={[0, 0.55, 1]}
        style={styles.container}
      >

        {/* BACKGROUND DECORATION */}

        <Animated.View
          style={[
            styles.circleOne,
            {
              transform: [{ translateY: circleOneY }],
            },
          ]}
        />

        <Animated.View
          style={[
            styles.circleTwo,
            {
              transform: [{ translateY: circleTwoY }],
            },
          ]}
        />

        <View style={styles.content}>

          {/* BRAND SECTION */}

          <Animated.View
            style={[
              styles.brandSection,
              {
                opacity: fadeAnim,
                transform: [{ scale: logoScale }],
              },
            ]}
          >

            <View style={styles.logoWrapper}>
              <LinearGradient
                colors={['#6495F5', '#3969DA', '#2855C6']}
                style={styles.logo}
              >
                <Text style={styles.logoText}>P</Text>
              </LinearGradient>

              <View style={styles.verifiedBadge}>
                <Ionicons
                  name="checkmark"
                  size={15}
                  color="#FFFFFF"
                />
              </View>
            </View>

            <Text style={styles.brandName}>
              PROJECT
              <Text style={styles.brandHighlight}>HUB</Text>
            </Text>

            <Text style={styles.brandTagline}>
              PLAN SMARTER. WORK BETTER.
            </Text>

            <View style={styles.brandDivider} />

          </Animated.View>

          {/* WELCOME CARD */}

          <Animated.View
            style={[
              styles.cardWrapper,
              {
                opacity: fadeAnim,
                transform: [{ translateY: cardAnim }],
              },
            ]}
          >

            <BlurView
              intensity={45}
              tint="light"
              style={styles.welcomeCard}
            >

              <LinearGradient
                colors={[
                  'rgba(255,255,255,0.92)',
                  'rgba(255,255,255,0.72)',
                ]}
                style={styles.cardInner}
              >

                <View style={styles.cardIcon}>
                  <Ionicons
                    name="layers-outline"
                    size={30}
                    color="#4775DF"
                  />
                </View>

                <Text style={styles.welcomeTitle}>
                  Welcome to your
                  {'\n'}
                  <Text style={styles.workspaceText}>
                    workspace
                  </Text>
                </Text>

                <Text style={styles.description}>
                  One connected platform to manage
                  {'\n'}
                  projects, collaborate with teams and
                  {'\n'}
                  achieve more.
                </Text>

                <View style={styles.featureRow}>
                  <View style={styles.featureDot} />

                  <Text style={styles.featureText}>
                    Plan. Collaborate. Achieve.
                  </Text>
                </View>

              </LinearGradient>

            </BlurView>

          </Animated.View>

          {/* LOADING SECTION */}

          <Animated.View
            style={[
              styles.loadingSection,
              {
                opacity: fadeAnim,
              },
            ]}
          >

            <View style={styles.progressTrack}>
              <Animated.View
                style={[
                  styles.progressFill,
                  {
                    width: progressWidth,
                  },
                ]}
              />
            </View>

            <Text style={styles.loadingText}>
              Preparing your workspace...
            </Text>

          </Animated.View>

          {/* FOOTER */}

          <View style={styles.footer}>

            <View style={styles.footerBrand}>
              <Ionicons
                name="shield-checkmark-outline"
                size={15}
                color="#8292AE"
              />

              <Text style={styles.footerText}>
                YOUR WORKSPACE. YOUR SUCCESS.
              </Text>
            </View>

            <Text style={styles.versionText}>
              PROJECTHUB  ·  VERSION 1.0
            </Text>

          </View>

        </View>

      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({

  ssrFallback: {
    flex: 1,
    minHeight: '100%',
    backgroundColor: '#F5F8FF',
  },

  safeArea: {
    flex: 1,
    backgroundColor: '#F5F8FF',
  },

  container: {
    flex: 1,
    overflow: 'hidden',
  },

  content: {
    flex: 1,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    paddingHorizontal: 26,
    paddingTop: 20,
    paddingBottom: 12,
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  /* BACKGROUND CIRCLES */

  circleOne: {
    position: 'absolute',
    width: 270,
    height: 270,
    borderRadius: 135,
    backgroundColor: 'rgba(100,149,245,0.09)',
    top: '23%',
    right: -115,
  },

  circleTwo: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(80,130,230,0.06)',
    bottom: '12%',
    left: -115,
  },

  /* BRAND */

  brandSection: {
    width: '100%',
    alignItems: 'center',
  },

  logoWrapper: {
    position: 'relative',
    marginBottom: 22,
  },

  logo: {
    width: 82,
    height: 82,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',

    shadowColor: '#3969DA',
    shadowOpacity: 0.24,
    shadowRadius: 18,
    shadowOffset: {
      width: 0,
      height: 9,
    },

    elevation: 9,
  },

  logoText: {
    color: '#FFFFFF',
    fontSize: 55,
    fontWeight: '900',
    lineHeight: 65,
  },

  verifiedBadge: {
    position: 'absolute',
    right: -5,
    bottom: 0,
    width: 25,
    height: 25,
    borderRadius: 13,
    backgroundColor: '#27B889',
    borderWidth: 3,
    borderColor: '#F5F8FF',
    justifyContent: 'center',
    alignItems: 'center',
  },

  brandName: {
    fontSize: 31,
    fontWeight: '900',
    color: '#172B50',
    letterSpacing: 1.5,
    textAlign: 'center',
  },

  brandHighlight: {
    color: '#4775DF',
  },

  brandTagline: {
    fontSize: 10,
    fontWeight: '800',
    color: '#8492AA',
    letterSpacing: 2.2,
    marginTop: 11,
    textAlign: 'center',
  },

  brandDivider: {
    width: 55,
    height: 4,
    borderRadius: 5,
    backgroundColor: '#4775DF',
    marginTop: 22,
  },

  /* WELCOME CARD */

  cardWrapper: {
    width: '100%',
    borderRadius: 30,
    overflow: 'hidden',

    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.95)',

    shadowColor: '#8BA8E2',
    shadowOpacity: 0.15,
    shadowRadius: 25,
    shadowOffset: {
      width: 0,
      height: 12,
    },

    elevation: 5,
  },

  welcomeCard: {
    width: '100%',
    borderRadius: 30,
    overflow: 'hidden',
  },

  cardInner: {
    width: '100%',
    paddingHorizontal: 20,
    paddingVertical: 28,
    alignItems: 'center',
  },

  cardIcon: {
    width: 62,
    height: 62,
    borderRadius: 20,
    backgroundColor: 'rgba(71,117,223,0.10)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 23,
  },

  welcomeTitle: {
    fontSize: 23,
    lineHeight: 31,
    fontWeight: '900',
    color: '#172B50',
    textAlign: 'center',
  },

  workspaceText: {
    color: '#4775DF',
  },

  description: {
    fontSize: 13,
    lineHeight: 23,
    color: '#7F8DA5',
    textAlign: 'center',
    marginTop: 18,
  },

  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 26,
  },

  featureDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#4775DF',
    marginRight: 10,
  },

  featureText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#4775DF',
    letterSpacing: 0.3,
  },

  /* LOADING */

  loadingSection: {
    width: '100%',
    alignItems: 'center',
    paddingTop: 8,
  },

  progressTrack: {
    width: 150,
    height: 5,
    backgroundColor: '#DCE5F7',
    borderRadius: 10,
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    backgroundColor: '#4775DF',
    borderRadius: 10,
  },

  loadingText: {
    color: '#8A98AE',
    fontSize: 11,
    marginTop: 12,
    letterSpacing: 0.2,
  },

  /* FOOTER */

  footer: {
    width: '100%',
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 4,
  },

  footerBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  footerText: {
    color: '#8292AE',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.5,
    textAlign: 'center',
  },

  versionText: {
    color: '#A9B5C9',
    fontSize: 9,
    letterSpacing: 1,
    marginTop: 10,
  },

});