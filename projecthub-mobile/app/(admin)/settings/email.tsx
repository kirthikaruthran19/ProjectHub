import React, { useCallback, useEffect, useState } from 'react';

import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  RefreshControl,
  StatusBar,
} from 'react-native';

import { Stack, useRouter } from 'expo-router';

import { apiRequest } from '../../../services/api';
import { useToast } from '../../../components/ToastProvider';

// --------------------------------------------------
// TYPES
// --------------------------------------------------

type EmailStatus = {
  success?: boolean;
  configured: boolean;
  provider: string;
  host: string;
  port: number;
  use_tls: boolean;
  sender_email: string;
  password_configured: boolean;
};

type EmailLog = {
  id: number;
  recipient: string;
  subject: string;
  event_type: string;
  status: 'QUEUED' | 'SENT' | 'FAILED' | string;
  attempts: number;
  error_message?: string;
  created_at: string;
  sent_at?: string | null;
};

type LogsResponse =
  | EmailLog[]
  | {
      results?: EmailLog[];
      data?: EmailLog[];
    };

// --------------------------------------------------
// MAIN SCREEN
// --------------------------------------------------

export default function EmailSettingsScreen() {
  const router = useRouter();
  const { showToast } = useToast();

  const [status, setStatus] = useState<EmailStatus | null>(null);
  const [logs, setLogs] = useState<EmailLog[]>([]);

  const [recipient, setRecipient] = useState('');

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // --------------------------------------------------
  // LOAD EMAIL CONFIGURATION AND LOGS
  // --------------------------------------------------

  const loadData = useCallback(
    async (quiet = false) => {
      if (quiet) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const [statusResult, logsResult] = await Promise.all([
          apiRequest<EmailStatus>(
            '/email/status/',
            'GET'
          ),

          apiRequest<LogsResponse>(
            '/email/logs/',
            'GET'
          ),
        ]);

        setStatus(statusResult);

        const rows = Array.isArray(logsResult)
          ? logsResult
          : logsResult.results ?? logsResult.data ?? [];

        setLogs(rows);
      } catch (error: any) {
        showToast(
          error?.message || 'Unable to load email settings.',
          'error'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  // --------------------------------------------------
  // SEND TEST EMAIL
  // --------------------------------------------------

  const sendTestEmail = async () => {
    const email = recipient.trim();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!email || !emailRegex.test(email)) {
      showToast(
        'Enter a valid recipient email address.',
        'error'
      );
      return;
    }

    if (!status?.configured) {
      showToast(
        'Email SMTP configuration is not ready.',
        'error'
      );
      return;
    }

    setSending(true);

    try {
      const result = await apiRequest<{
        success: boolean;
        message: string;
      }>(
        '/email/test/',
        'POST',
        {
          recipient: email,
        }
      );

      showToast(
        result.message || 'Test email request completed.',
        result.success ? 'success' : 'error'
      );

      setRecipient('');

      await loadData(true);
    } catch (error: any) {
      showToast(
        error?.message || 'Test email could not be sent.',
        'error'
      );

      await loadData(true);
    } finally {
      setSending(false);
    }
  };

  // --------------------------------------------------
  // STATUS HELPERS
  // --------------------------------------------------

  const statusColor = status?.configured
    ? '#16845B'
    : '#C47A13';

  const getLogStatusStyle = (value: string) => {
    switch (value) {
      case 'SENT':
        return styles.sent;

      case 'FAILED':
        return styles.failed;

      default:
        return styles.queued;
    }
  };

  // --------------------------------------------------
  // LOADING SCREEN
  // --------------------------------------------------

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Stack.Screen
          options={{
            title: 'Email Settings',
            headerShown: false,
          }}
        />

        <ActivityIndicator
          size="large"
          color="#2563EB"
        />

        <Text style={styles.muted}>
          Loading email configuration...
        </Text>
      </View>
    );
  }

  // --------------------------------------------------
  // MAIN UI
  // --------------------------------------------------

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" />

      <Stack.Screen
        options={{
          title: 'Email Settings',
          headerShown: false,
        }}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData(true)}
            tintColor="#2563EB"
          />
        }
      >
        {/* HEADER */}

        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
            activeOpacity={0.7}
          >
            <Text style={styles.backText}>‹</Text>
          </TouchableOpacity>

          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>
              ADMINISTRATION
            </Text>

            <Text style={styles.title}>
              Email Settings
            </Text>

            <Text style={styles.subtitle}>
              SMTP connection, test delivery and email history.
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => loadData(true)}
            style={styles.refreshButton}
            disabled={refreshing}
            activeOpacity={0.7}
          >
            <Text style={styles.refreshText}>
              {refreshing ? 'Loading...' : 'Refresh'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* SMTP CONNECTION */}

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>
              SMTP Connection
            </Text>

            <View
              style={[
                styles.statusPill,
                {
                  backgroundColor: status?.configured
                    ? '#E7F6EF'
                    : '#FFF4E5',
                },
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor: statusColor,
                  },
                ]}
              />

              <Text
                style={[
                  styles.statusText,
                  {
                    color: statusColor,
                  },
                ]}
              >
                {status?.configured
                  ? 'Configured'
                  : 'Not configured'}
              </Text>
            </View>
          </View>

          <InfoRow
            label="Provider"
            value={status?.provider || 'SMTP'}
          />

          <InfoRow
            label="SMTP host"
            value={status?.host || '—'}
          />

          <InfoRow
            label="Port"
            value={String(status?.port ?? '—')}
          />

          <InfoRow
            label="TLS"
            value={status?.use_tls ? 'Enabled' : 'Disabled'}
          />

          <InfoRow
            label="Sender email"
            value={status?.sender_email || 'Not set'}
          />

          <InfoRow
            label="Password"
            value={
              status?.password_configured
                ? 'Configured (hidden)'
                : 'Not configured'
            }
            last
          />

          <Text style={styles.helper}>
            SMTP credentials are managed through backend
            environment variables. They are never displayed
            or stored in this screen.
          </Text>
        </View>

        {/* TEST EMAIL */}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            Send a Test Email
          </Text>

          <Text style={styles.sectionDescription}>
            Send a test message to verify the configured
            SMTP connection.
          </Text>

          <Text style={styles.fieldLabel}>
            Recipient email
          </Text>

          <TextInput
            value={recipient}
            onChangeText={setRecipient}
            placeholder="name@example.com"
            placeholderTextColor="#94A3B8"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.input}
            editable={!sending}
          />

          <TouchableOpacity
            style={[
              styles.primaryButton,
              sending && styles.disabledButton,
            ]}
            onPress={sendTestEmail}
            disabled={sending}
            activeOpacity={0.8}
          >
            {sending ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryButtonText}>
                Send Test Email
              </Text>
            )}
          </TouchableOpacity>
        </View>

        {/* EMAIL LOGS */}

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>
              Recent Email Logs
            </Text>

            <Text style={styles.count}>
              {logs.length}
            </Text>
          </View>

          {logs.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>
                No email activity yet
              </Text>

              <Text style={styles.muted}>
                Sent and failed email attempts will appear here.
              </Text>
            </View>
          ) : (
            logs.slice(0, 20).map((log) => (
              <View
                key={String(log.id)}
                style={styles.logItem}
              >
                <View style={styles.logTop}>
                  <Text
                    style={styles.logSubject}
                    numberOfLines={1}
                  >
                    {log.subject}
                  </Text>

                  <Text
                    style={[
                      styles.logStatus,
                      getLogStatusStyle(log.status),
                    ]}
                  >
                    {log.status}
                  </Text>
                </View>

                <Text style={styles.logRecipient}>
                  {log.recipient}
                </Text>

                <Text style={styles.logMeta}>
                  {log.event_type.replace(/_/g, ' ')}
                  {' · '}
                  {new Date(log.created_at).toLocaleString()}
                </Text>

                {!!log.error_message && (
                  <Text style={styles.errorText}>
                    {log.error_message}
                  </Text>
                )}
              </View>
            ))
          )}
        </View>

        {/* SECURITY INFORMATION */}

        <View style={styles.securityNote}>
          <Text style={styles.securityNoteTitle}>
            Email Security
          </Text>

          <Text style={styles.securityNoteText}>
            Email credentials are securely maintained on
            the backend. Only authorized administrators
            can access email configuration and delivery
            information.
          </Text>
        </View>

      </ScrollView>
    </View>
  );
}

// --------------------------------------------------
// INFORMATION ROW
// --------------------------------------------------

function InfoRow({
  label,
  value,
  last = false,
}: {
  label: string;
  value: string;
  last?: boolean;
}) {
  return (
    <View
      style={[
        styles.infoRow,
        last && styles.lastRow,
      ]}
    >
      <Text style={styles.infoLabel}>
        {label}
      </Text>

      <Text style={styles.infoValue}>
        {value}
      </Text>
    </View>
  );
}

// --------------------------------------------------
// STYLES
// --------------------------------------------------

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F4F7FC',
  },

  content: {
    padding: 20,
    paddingBottom: 36,
    maxWidth: 980,
    width: '100%',
    alignSelf: 'center',
  },

  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F4F7FC',
    gap: 12,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 22,
    gap: 12,
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5EAF3',
  },

  backText: {
    color: '#172B4D',
    fontSize: 30,
    lineHeight: 34,
  },

  headerCopy: {
    flex: 1,
  },

  eyebrow: {
    color: '#2563EB',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
  },

  title: {
    color: '#14233F',
    fontSize: 25,
    fontWeight: '800',
    marginTop: 3,
  },

  subtitle: {
    color: '#718096',
    fontSize: 12,
    marginTop: 4,
  },

  refreshButton: {
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 11,
    backgroundColor: '#EAF1FF',
  },

  refreshText: {
    color: '#2457C5',
    fontWeight: '700',
    fontSize: 12,
  },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E8EDF5',
    shadowColor: '#1D3557',
    shadowOpacity: 0.04,
    shadowRadius: 12,
    shadowOffset: {
      width: 0,
      height: 5,
    },
    elevation: 2,
  },

  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 13,
    gap: 10,
  },

  cardTitle: {
    color: '#172B4D',
    fontSize: 16,
    fontWeight: '800',
  },

  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 5,
  },

  statusText: {
    fontSize: 11,
    fontWeight: '800',
  },

  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F3F8',
    gap: 12,
  },

  lastRow: {
    borderBottomWidth: 0,
  },

  infoLabel: {
    color: '#718096',
    fontSize: 12,
  },

  infoValue: {
    color: '#263957',
    fontSize: 12,
    fontWeight: '700',
    flexShrink: 1,
    textAlign: 'right',
  },

  helper: {
    color: '#718096',
    fontSize: 11,
    lineHeight: 17,
    backgroundColor: '#F6F8FC',
    padding: 11,
    borderRadius: 10,
    marginTop: 8,
  },

  sectionDescription: {
    color: '#718096',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 6,
    marginBottom: 16,
  },

  fieldLabel: {
    color: '#344563',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 7,
  },

  input: {
    height: 47,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#DCE4F0',
    backgroundColor: '#FBFCFE',
    paddingHorizontal: 13,
    color: '#172B4D',
    fontSize: 13,
    outlineStyle: 'none' as any,
  },

  primaryButton: {
    height: 46,
    borderRadius: 11,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 13,
  },

  disabledButton: {
    opacity: 0.65,
  },

  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },

  count: {
    color: '#2563EB',
    backgroundColor: '#EAF1FF',
    overflow: 'hidden',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
    fontSize: 11,
    fontWeight: '800',
  },

  emptyState: {
    alignItems: 'center',
    paddingVertical: 26,
  },

  emptyTitle: {
    color: '#344563',
    fontWeight: '700',
    fontSize: 13,
    marginBottom: 5,
  },

  muted: {
    color: '#8996A8',
    fontSize: 12,
  },

  logItem: {
    paddingVertical: 13,
    borderTopWidth: 1,
    borderTopColor: '#F0F3F8',
  },

  logTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },

  logSubject: {
    flex: 1,
    color: '#263957',
    fontSize: 12,
    fontWeight: '800',
  },

  logStatus: {
    fontSize: 9,
    fontWeight: '900',
    overflow: 'hidden',
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 8,
  },

  sent: {
    color: '#16845B',
    backgroundColor: '#E7F6EF',
  },

  failed: {
    color: '#C43D4B',
    backgroundColor: '#FDECEF',
  },

  queued: {
    color: '#A66B12',
    backgroundColor: '#FFF4E5',
  },

  logRecipient: {
    color: '#52627A',
    fontSize: 11,
    marginTop: 5,
  },

  logMeta: {
    color: '#98A2B3',
    fontSize: 10,
    marginTop: 4,
  },

  errorText: {
    color: '#C43D4B',
    fontSize: 10,
    lineHeight: 15,
    marginTop: 6,
  },

  securityNote: {
    backgroundColor: '#EAF1FF',
    borderRadius: 14,
    padding: 16,
    marginTop: 3,
  },

  securityNoteTitle: {
    color: '#2457C5',
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 6,
  },

  securityNoteText: {
    color: '#52627A',
    fontSize: 11,
    lineHeight: 18,
  },
});