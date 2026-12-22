import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Check, ChevronDown } from 'lucide-react-native';

import { apiRequest } from '../../../../services/api';
import {
  getTeamById,
  updateTeam,
} from '../../../../services/teamService';
import { Team, TeamPayload, TeamStatus } from '../../../../types/team';
import { useToast } from '../../../../components/ToastProvider';

interface Department {
  id: number;
  name: string;
  code: string;
  status: string;
}

interface DepartmentResponse {
  results?: Department[];
}

export default function EditTeamScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { showToast } = useToast();

  const [team, setTeam] = useState<Team | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);

  const [teamCode, setTeamCode] = useState('');
  const [teamName, setTeamName] = useState('');
  const [description, setDescription] = useState('');
  const [departmentId, setDepartmentId] = useState<number | null>(null);
  const [status, setStatus] = useState<TeamStatus>('ACTIVE');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [departmentModal, setDepartmentModal] = useState(false);

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    try {
      setLoading(true);

      const [teamData, departmentResponse] = await Promise.all([
        getTeamById(Number(id)),
        apiRequest<DepartmentResponse | Department[]>(
          '/departments/?status=ACTIVE',
          'GET'
        ),
      ]);

      setTeam(teamData);
      setTeamCode(teamData.team_code);
      setTeamName(teamData.team_name);
      setDescription(teamData.description || '');
      setDepartmentId(teamData.department);
      setStatus(teamData.status);

      const departmentList = Array.isArray(departmentResponse)
        ? departmentResponse
        : departmentResponse.results ?? [];

      setDepartments(departmentList);
    } catch (error: any) {
      showToast(
        error?.message || 'Unable to load team details.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  const validateForm = () => {
    if (!teamCode.trim()) {
      showToast('Enter a team code.', 'error');
      return false;
    }

    if (!teamName.trim() || teamName.trim().length < 3) {
      showToast('Team name must contain at least 3 characters.', 'error');
      return false;
    }

    if (!departmentId) {
      showToast('Select a department.', 'error');
      return false;
    }

    return true;
  };

  const handleUpdate = async () => {
    if (!validateForm() || !team) return;

    const payload: Partial<TeamPayload> = {
      team_code: teamCode.trim().toUpperCase(),
      team_name: teamName.trim(),
      description: description.trim(),
      department: departmentId!,
      status,
    };

    try {
      setSaving(true);

      await updateTeam(team.id, payload);

      showToast('Team updated successfully.', 'success');

      router.replace({
  pathname: '/(admin)/teams/[id]',
  params: { id: String(team.id) },
});
    } catch (error: any) {
      showToast(
        error?.message || 'Unable to update team.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={styles.loadingText}>Loading team details...</Text>
      </View>
    );
  }

  if (!team) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Team details not found.</Text>

        <Pressable
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const selectedDepartment = departments.find(
    item => item.id === departmentId
  );

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Pressable
            style={styles.backIcon}
            onPress={() => router.back()}
          >
            <ArrowLeft size={21} color="#172554" />
          </Pressable>

          <View style={styles.headerText}>
            <Text style={styles.title}>Edit Team</Text>
            <Text style={styles.subtitle}>
              Update team information and settings
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Team Information</Text>

          <Text style={styles.label}>Team Code *</Text>
          <TextInput
            style={styles.input}
            value={teamCode}
            onChangeText={setTeamCode}
            placeholder="Example: TEAM-001"
            placeholderTextColor="#94A3B8"
            autoCapitalize="characters"
          />

          <Text style={styles.label}>Team Name *</Text>
          <TextInput
            style={styles.input}
            value={teamName}
            onChangeText={setTeamName}
            placeholder="Enter team name"
            placeholderTextColor="#94A3B8"
          />

          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={description}
            onChangeText={setDescription}
            placeholder="Enter team description"
            placeholderTextColor="#94A3B8"
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />

          <Text style={styles.label}>Department *</Text>

          <Pressable
            style={styles.selectButton}
            onPress={() => setDepartmentModal(true)}
          >
            <Text
              style={[
                styles.selectText,
                !selectedDepartment && styles.placeholder,
              ]}
            >
              {selectedDepartment?.name || 'Select department'}
            </Text>

            <ChevronDown size={19} color="#64748B" />
          </Pressable>

          <Text style={styles.label}>Team Status</Text>

          <View style={styles.statusContainer}>
            {(['ACTIVE', 'INACTIVE'] as TeamStatus[]).map(item => {
              const selected = status === item;

              return (
                <Pressable
                  key={item}
                  onPress={() => setStatus(item)}
                  style={[
                    styles.statusButton,
                    selected && styles.statusButtonSelected,
                  ]}
                >
                  {selected && <Check size={15} color="#FFFFFF" />}

                  <Text
                    style={[
                      styles.statusText,
                      selected && styles.statusTextSelected,
                    ]}
                  >
                    {item === 'ACTIVE' ? 'Active' : 'Inactive'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>Team Leader</Text>
          <Text style={styles.infoDescription}>
            {team.team_leader_name
              ? `Current Team Leader: ${team.team_leader_name}`
              : 'No team leader assigned.'}
          </Text>
          <Text style={styles.infoHint}>
            To change the Team Leader, use the Team Details screen.
          </Text>
        </View>

        <View style={styles.actions}>
          <Pressable
            style={styles.cancelButton}
            onPress={() => router.back()}
            disabled={saving}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>

          <Pressable
            style={[
              styles.saveButton,
              saving && styles.disabledButton,
            ]}
            onPress={handleUpdate}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Check size={18} color="#FFFFFF" />
                <Text style={styles.saveText}>Save Changes</Text>
              </>
            )}
          </Pressable>
        </View>
      </ScrollView>

      <Modal
        visible={departmentModal}
        transparent
        animationType="fade"
        onRequestClose={() => setDepartmentModal(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setDepartmentModal(false)}
        >
          <Pressable
            style={styles.modalCard}
            onPress={event => event.stopPropagation()}
          >
            <Text style={styles.modalTitle}>Select Department</Text>

            <ScrollView style={styles.departmentList}>
              {departments.map(department => {
                const selected = department.id === departmentId;

                return (
                  <Pressable
                    key={department.id}
                    style={styles.departmentItem}
                    onPress={() => {
                      setDepartmentId(department.id);
                      setDepartmentModal(false);
                    }}
                  >
                    <Text style={styles.departmentName}>
                      {department.name}
                    </Text>

                    {selected && (
                      <Check size={18} color="#2563EB" />
                    )}
                  </Pressable>
                );
              })}

              {departments.length === 0 && (
                <Text style={styles.emptyText}>
                  No active departments available.
                </Text>
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F8FF',
  },
  content: {
    padding: 20,
    paddingBottom: 45,
    maxWidth: 900,
    width: '100%',
    alignSelf: 'center',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F8FF',
    padding: 24,
  },
  loadingText: {
    color: '#64748B',
    marginTop: 12,
  },
  errorText: {
    color: '#DC2626',
    fontSize: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 22,
  },
  backIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 13,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 25,
    fontWeight: '800',
    color: '#172554',
  },
  subtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 4,
  },
  card: {
    backgroundColor: '#FFFFFF',
    padding: 22,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E8EEF8',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#172554',
    marginBottom: 22,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 8,
    marginTop: 17,
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: '#DCE5F2',
    borderRadius: 11,
    paddingHorizontal: 14,
    color: '#172554',
    fontSize: 14,
    backgroundColor: '#FFFFFF',
    outlineStyle: 'none',
  } as any,
  textArea: {
    minHeight: 105,
    paddingTop: 13,
  },
  selectButton: {
    minHeight: 49,
    borderWidth: 1,
    borderColor: '#DCE5F2',
    borderRadius: 11,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectText: {
    fontSize: 14,
    color: '#172554',
  },
  placeholder: {
    color: '#94A3B8',
  },
  statusContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  statusButton: {
    minWidth: 115,
    minHeight: 43,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#DCE5F2',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 13,
  },
  statusButtonSelected: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  statusText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  statusTextSelected: {
    color: '#FFFFFF',
  },
  infoCard: {
    padding: 18,
    borderRadius: 16,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#DBEAFE',
    marginBottom: 20,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1E40AF',
  },
  infoDescription: {
    fontSize: 13,
    color: '#334155',
    marginTop: 8,
  },
  infoHint: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 6,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  cancelButton: {
    minHeight: 47,
    paddingHorizontal: 22,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelText: {
    color: '#475569',
    fontWeight: '700',
  },
  saveButton: {
    minHeight: 47,
    paddingHorizontal: 22,
    borderRadius: 11,
    backgroundColor: '#2563EB',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 9,
  },
  disabledButton: {
    opacity: 0.6,
  },
  saveText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '75%',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#172554',
    marginBottom: 15,
  },
  departmentList: {
    maxHeight: 400,
  },
  departmentItem: {
    minHeight: 52,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2F7',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  departmentName: {
    fontSize: 14,
    color: '#334155',
  },
  emptyText: {
    color: '#64748B',
    paddingVertical: 20,
    textAlign: 'center',
  },
  backButton: {
    marginTop: 18,
    backgroundColor: '#2563EB',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
  },
  backButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});