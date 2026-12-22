import React, { useCallback, useEffect, useState } from 'react';

import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { apiRequest } from '../../services/api';

import { updateWorkflowStageExecution } from '../../services/workflowService';

import type { WorkflowStageExecution } from '../../types/workflow';

import { useToast } from '../ToastProvider';

const COLORS = {
  background: '#F5F8FD',
  white: '#FFFFFF',
  primary: '#356AE6',
  primaryLight: '#EAF0FF',
  navy: '#172B4D',
  secondary: '#66758F',
  border: '#E5EAF2',
  green: '#15966B',
  red: '#D94B55',
};

interface DepartmentOption {
  id: number;
  name: string;
  status?: string;
}

interface TeamOption {
  id: number;
  team_name: string;
  department?: number;
  status?: string;
}

interface EmployeeOption {
  id: number;
  employee_code: string;
  user_name?: string;
  employee_name?: string;
  department?: number;
  status?: string;
}

interface Props {
  workflowId: number;
  stage: WorkflowStageExecution;
  onUpdated: () => void;
}

type SelectionType = 'DEPARTMENT' | 'TEAM' | 'EMPLOYEE';

function normalizeList<T>(response: unknown): T[] {
  if (Array.isArray(response)) {
    return response as T[];
  }

  if (
    response &&
    typeof response === 'object' &&
    'results' in response
  ) {
    const results = (response as { results?: unknown }).results;
    return Array.isArray(results) ? results as T[] : [];
  }

  return [];
}

export default function WorkflowStageAssignment({
  workflowId,
  stage,
  onUpdated,
}: Props) {
  const { showToast } = useToast();

  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [teams, setTeams] = useState<TeamOption[]>([]);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [departmentId, setDepartmentId] = useState<number | null>(
    stage.assigned_department ?? null
  );

  const [teamId, setTeamId] = useState<number | null>(
    stage.assigned_team ?? null
  );

  const [employeeId, setEmployeeId] = useState<number | null>(
    stage.assigned_employee ?? null
  );

  const [selectionType, setSelectionType] =
    useState<SelectionType | null>(null);

  const [search, setSearch] = useState('');

  const loadOptions = useCallback(async () => {
    try {
      setLoading(true);

      const [
        departmentResponse,
        teamResponse,
        employeeResponse,
      ] = await Promise.all([
        apiRequest<unknown>('/departments/', 'GET'),
        apiRequest<unknown>('/teams/', 'GET'),
        apiRequest<unknown>('/employees/', 'GET'),
      ]);

      setDepartments(
        normalizeList<DepartmentOption>(departmentResponse)
          .filter(item => !item.status || item.status === 'ACTIVE')
      );

      setTeams(
        normalizeList<TeamOption>(teamResponse)
          .filter(item => !item.status || item.status === 'ACTIVE')
      );

      setEmployees(
        normalizeList<EmployeeOption>(employeeResponse)
          .filter(item => !item.status || item.status === 'ACTIVE')
      );
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : 'Unable to load assignment options.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadOptions();
  }, [loadOptions]);

  useEffect(() => {
    setDepartmentId(stage.assigned_department ?? null);
    setTeamId(stage.assigned_team ?? null);
    setEmployeeId(stage.assigned_employee ?? null);
  }, [
    stage.id,
    stage.assigned_department,
    stage.assigned_team,
    stage.assigned_employee,
  ]);

  const selectedDepartment = departments.find(
    item => item.id === departmentId
  );

  const selectedTeam = teams.find(
    item => item.id === teamId
  );

  const selectedEmployee = employees.find(
    item => item.id === employeeId
  );

  const getEmployeeName = (employee: EmployeeOption) =>
    employee.employee_name ||
    employee.user_name ||
    employee.employee_code;

  const filteredOptions = (() => {
    const term = search.toLowerCase().trim();

    if (selectionType === 'DEPARTMENT') {
      return departments.filter(item =>
        item.name.toLowerCase().includes(term)
      );
    }

    if (selectionType === 'TEAM') {
      return teams.filter(item =>
        item.team_name.toLowerCase().includes(term)
      );
    }

    if (selectionType === 'EMPLOYEE') {
      return employees.filter(item =>
        `${getEmployeeName(item)} ${item.employee_code}`
          .toLowerCase()
          .includes(term)
      );
    }

    return [];
  })();

  const selectOption = (id: number | null) => {
    if (selectionType === 'DEPARTMENT') {
      setDepartmentId(id);

      // Changing the department clears potentially incompatible selections.
      setTeamId(null);
      setEmployeeId(null);
    }

    if (selectionType === 'TEAM') {
      setTeamId(id);
      setEmployeeId(null);
    }

    if (selectionType === 'EMPLOYEE') {
      setEmployeeId(id);
    }

    setSelectionType(null);
    setSearch('');
  };

  const handleSave = async () => {
    if (saving) return;

    if (teamId && !departmentId) {
      showToast(
        'Select a department before assigning a team.',
        'error'
      );
      return;
    }

    if (employeeId && !teamId) {
      showToast(
        'Select a team before assigning an employee.',
        'error'
      );
      return;
    }

    try {
      setSaving(true);

      await updateWorkflowStageExecution(
        workflowId,
        stage.id,
        {
          assigned_department: departmentId,
          assigned_team: teamId,
          assigned_employee: employeeId,
        }
      );

      showToast(
        'Stage assignment updated successfully.',
        'success'
      );

      onUpdated();
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : 'Unable to update stage assignment.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  const openSelector = (type: SelectionType) => {
    setSearch('');
    setSelectionType(type);
  };

  const renderSelector = (
    label: string,
    value: string,
    type: SelectionType,
    disabled = false
  ) => (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>

      <TouchableOpacity
        style={[
          styles.selector,
          disabled && styles.disabledSelector,
        ]}
        disabled={disabled}
        onPress={() => openSelector(type)}
      >
        <Text
          style={[
            styles.selectorText,
            !value && styles.placeholder,
          ]}
        >
          {value || `Select ${label.toLowerCase()}`}
        </Text>

        <Text style={styles.arrow}>▼</Text>
      </TouchableOpacity>
    </View>
  );

  const renderSelectionModal = () => (
    <Modal
      visible={selectionType !== null}
      transparent
      animationType="fade"
      onRequestClose={() => setSelectionType(null)}
    >
      <View style={styles.backdrop}>
        <View style={styles.selectionModal}>
          <Text style={styles.modalTitle}>
            Select {
              selectionType === 'DEPARTMENT'
                ? 'Department'
                : selectionType === 'TEAM'
                  ? 'Team'
                  : 'Employee'
            }
          </Text>

          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search..."
            placeholderTextColor="#98A3B5"
          />

          <ScrollView
            style={styles.optionsList}
            keyboardShouldPersistTaps="handled"
          >
            <TouchableOpacity
              style={styles.option}
              onPress={() => selectOption(null)}
            >
              <Text style={styles.optionText}>
                Not assigned
              </Text>
            </TouchableOpacity>

            {filteredOptions.map(option => {
              const name =
                selectionType === 'DEPARTMENT'
                  ? (option as DepartmentOption).name
                  : selectionType === 'TEAM'
                    ? (option as TeamOption).team_name
                    : getEmployeeName(option as EmployeeOption);

              const optionId = (option as {
                id: number;
              }).id;

              return (
                <TouchableOpacity
                  key={optionId}
                  style={styles.option}
                  onPress={() => selectOption(optionId)}
                >
                  <Text style={styles.optionText}>
                    {name}
                  </Text>
                </TouchableOpacity>
              );
            })}

            {!loading && filteredOptions.length === 0 && (
              <Text style={styles.emptyText}>
                No matching records found.
              </Text>
            )}
          </ScrollView>

          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => setSelectionType(null)}
          >
            <Text style={styles.closeButtonText}>
              Close
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.title}>
            Stage Assignment
          </Text>

          <Text style={styles.subtitle}>
            Assign responsibility for this workflow stage.
          </Text>
        </View>

        {loading && (
          <ActivityIndicator color={COLORS.primary} />
        )}
      </View>

      {renderSelector(
        'Department',
        selectedDepartment?.name || '',
        'DEPARTMENT'
      )}

      {renderSelector(
        'Team',
        selectedTeam?.team_name || '',
        'TEAM',
        !departmentId
      )}

      {renderSelector(
        'Employee',
        selectedEmployee
          ? getEmployeeName(selectedEmployee)
          : '',
        'EMPLOYEE',
        !teamId
      )}

      <TouchableOpacity
        style={[
          styles.saveButton,
          saving && styles.disabledButton,
        ]}
        onPress={handleSave}
        disabled={saving || loading}
      >
        {saving ? (
          <ActivityIndicator color={COLORS.white} />
        ) : (
          <Text style={styles.saveButtonText}>
            Save Assignment
          </Text>
        )}
      </TouchableOpacity>

      {renderSelectionModal()}
    </View>
  );
}

// ======================================================
// STYLES
// ======================================================

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginTop: 14,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },

  headerContent: {
    flex: 1,
  },

  title: {
    color: COLORS.navy,
    fontSize: 14,
    fontWeight: '800',
  },

  subtitle: {
    color: COLORS.secondary,
    fontSize: 10,
    lineHeight: 16,
    marginTop: 5,
  },

  field: {
    marginTop: 12,
  },

  label: {
    color: COLORS.navy,
    fontSize: 10,
    fontWeight: '700',
    marginBottom: 7,
  },

  selector: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 9,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  disabledSelector: {
    backgroundColor: '#F1F3F7',
    opacity: 0.6,
  },

  selectorText: {
    color: COLORS.navy,
    fontSize: 11,
  },

  placeholder: {
    color: '#98A3B5',
  },

  arrow: {
    color: COLORS.secondary,
    fontSize: 9,
  },

  saveButton: {
    minHeight: 44,
    borderRadius: 9,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
  },

  disabledButton: {
    opacity: 0.6,
  },

  saveButtonText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '800',
  },

  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(20,35,60,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },

  selectionModal: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '80%',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 19,
  },

  modalTitle: {
    color: COLORS.navy,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 14,
  },

  searchInput: {
    minHeight: 43,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 9,
    paddingHorizontal: 12,
    color: COLORS.navy,
    fontSize: 11,
  },

  optionsList: {
    maxHeight: 300,
    marginTop: 10,
  },

  option: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  optionText: {
    color: COLORS.navy,
    fontSize: 11,
  },

  emptyText: {
    color: COLORS.secondary,
    fontSize: 11,
    textAlign: 'center',
    padding: 20,
  },

  closeButton: {
    minHeight: 42,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 14,
  },

  closeButtonText: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '700',
  },
});