import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

export default function RegistrationScreen() {
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [invitationCode, setInvitationCode] = useState('');

  const handleContinue = () => {
    if (!email.trim() || !invitationCode.trim()) {
      Alert.alert('Required', 'Please enter your email and invitation code.');
      return;
    }

    router.push('/verify-otp' as any);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.brand}>
        <LinearGradient
          colors={['#101B38', '#315CEB']}
          style={styles.logo}
        >
          <Text style={styles.logoText}>P</Text>
        </LinearGradient>

        <Text style={styles.brandTitle}>PROJECT<Text style={styles.gold}>HUB</Text></Text>
      </View>

      <Text style={styles.title}>Activate Your Account</Text>
      <Text style={styles.subtitle}>
        Welcome to ProjectHub. Enter your invitation details to continue.
      </Text>

      <Text style={styles.label}>Email Address</Text>
      <View style={styles.inputBox}>
        <Ionicons name="mail-outline" size={20} color="#71809D" />
        <TextInput
          style={styles.input}
          placeholder="Enter your registered email"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />
      </View>

      <Text style={styles.label}>Invitation Code</Text>
      <View style={styles.inputBox}>
        <Ionicons name="key-outline" size={20} color="#71809D" />
        <TextInput
          style={styles.input}
          placeholder="Enter invitation code"
          value={invitationCode}
          onChangeText={setInvitationCode}
          autoCapitalize="characters"
        />
      </View>

      <TouchableOpacity onPress={handleContinue} activeOpacity={0.85}>
        <LinearGradient
          colors={['#416FF0', '#214BC5']}
          style={styles.button}
        >
          <Text style={styles.buttonText}>Continue</Text>
          <Ionicons name="arrow-forward" size={19} color="#FFFFFF" />
        </LinearGradient>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.replace('/login' as any)}>
        <Text style={styles.back}>Back to Login</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#F5F7FC',
    padding: 25,
    justifyContent: 'center',
  },
  brand: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logo: {
    width: 65,
    height: 65,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    color: '#F0D99E',
    fontSize: 38,
    fontWeight: '900',
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#101B38',
    marginTop: 12,
    letterSpacing: 2,
  },
  gold: {
    color: '#B88B3D',
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: '#172544',
  },
  subtitle: {
    color: '#8290A8',
    fontSize: 13,
    lineHeight: 21,
    marginTop: 10,
    marginBottom: 25,
  },
  label: {
    color: '#243451',
    fontWeight: '700',
    marginBottom: 9,
    marginTop: 18,
  },
  inputBox: {
    height: 55,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E9F2',
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
  },
  input: {
    flex: 1,
    marginLeft: 12,
    color: '#172544',
    outlineStyle: 'none',
  } as any,
  button: {
    height: 55,
    borderRadius: 13,
    marginTop: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15,
  },
  back: {
    textAlign: 'center',
    color: '#315CEB',
    fontWeight: '700',
    marginTop: 25,
  },
});