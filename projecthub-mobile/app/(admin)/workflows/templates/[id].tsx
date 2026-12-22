import React, {
  useCallback,
  useEffect,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  useLocalSearchParams,
  useRouter,
} from 'expo-router';

import {
  getWorkflowTemplateById,
  getWorkflowStages,
  createWorkflowStage,
  updateWorkflowStage,
  deleteWorkflowStage,
  updateWorkflowTemplate,
} from '../../../../services/workflowService';

import { apiRequest } from '../../../../services/api';

import type {
  WorkflowTemplate,
  WorkflowStage,
  WorkflowStagePayload,
} from '../../../../types/workflow';

import { useToast } from '../../../../components/ToastProvider';

// ======================================================
// COLORS
// ======================================================

const COLORS = {
  background: '#F5F8FD',
  white: '#FFFFFF',
  primary: '#356AE6',
  primaryLight: '#EAF0FF',
  navy: '#172B4D',
  secondary: '#66758F',
  border: '#E5EAF2',
  green: '#15966B',
  greenLight: '#E6F7F0',
  red: '#D94B55',
  redLight: '#FFF0F0',
  orange: '#D88927',
  orangeLight: '#FFF4E5',
};

// ======================================================
// TYPES
// ======================================================

interface DepartmentOption {
  id: number;
  name: string;
  code?: string;
  status?: string;
}

interface DepartmentListResponse {
  count?: number;
  results?: DepartmentOption[];
}

type ModalType = 'ADD' | 'EDIT' | 'DELETE' | null;

// ======================================================
// HELPER
// ======================================================

function normalizeList<T>(response: unknown): T[] {
  if (Array.isArray(response)) {
    return response as T[];
  }

  if (
    response &&
    typeof response === 'object' &&
    'results' in response
  ) {
    const results = (response as {
      results?: unknown;
    }).results;

    return Array.isArray(results)
      ? (results as T[])
      : [];
  }

  return [];
}

// ======================================================
// COMPONENT
// ======================================================

export default function WorkflowTemplateDetailsScreen() {
  const router = useRouter();

  const { id } = useLocalSearchParams<{
    id: string;
  }>();

  const templateId = Number(id);

  const { showToast } = useToast();

  // ==================================================
  // TEMPLATE AND STAGE STATES
  // ==================================================

  const [template, setTemplate] =
    useState<WorkflowTemplate | null>(null);

  const [stages, setStages] =
    useState<WorkflowStage[]>([]);

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  // ==================================================
  // DEPARTMENT STATES
  // ==================================================

  const [departments, setDepartments] =
    useState<DepartmentOption[]>([]);

  const [departmentsLoading, setDepartmentsLoading] =
    useState(false);

  const [departmentModalVisible, setDepartmentModalVisible] =
    useState(false);

  const [departmentSearch, setDepartmentSearch] =
    useState('');

  const [selectedDepartment, setSelectedDepartment] =
    useState<DepartmentOption | null>(null);

  // ==================================================
  // FORM STATES
  // ==================================================

  const [modalType, setModalType] =
    useState<ModalType>(null);

  const [selectedStage, setSelectedStage] =
    useState<WorkflowStage | null>(null);

  const [stageName, setStageName] = useState('');

  const [description, setDescription] = useState('');

  const [sequence, setSequence] = useState('1');

  const [requiresApproval, setRequiresApproval] =
    useState(false);

  const [isMandatory, setIsMandatory] =
    useState(true);

  const [estimatedDays, setEstimatedDays] =
    useState('1');

  const [errors, setErrors] =
    useState<Record<string, string>>({});

  // ==================================================
  // LOAD TEMPLATE AND STAGES
  // ==================================================

  const loadDetails = useCallback(
    async (showLoader = true) => {
      if (!Number.isInteger(templateId) || templateId <= 0) {
        setLoading(false);
        showToast('Invalid template ID.', 'error');
        return;
      }

      try {
        if (showLoader) {
          setLoading(true);
        }

        const [
          templateResponse,
          stagesResponse,
        ] = await Promise.all([
          getWorkflowTemplateById(templateId),
          getWorkflowStages(templateId),
        ]);

        setTemplate(templateResponse);

        const stageList =
          normalizeList<WorkflowStage>(stagesResponse);

        setStages(
          [...stageList].sort(
            (a, b) => a.sequence - b.sequence
          )
        );
      } catch (error) {
        showToast(
          error instanceof Error
            ? error.message
            : 'Unable to load workflow template.',
          'error'
        );
      } finally {
        if (showLoader) {
          setLoading(false);
        }
      }
    },
    [templateId, showToast]
  );

  // ==================================================
  // LOAD DEPARTMENTS
  // ==================================================

  const loadDepartments = useCallback(async () => {
    try {
      setDepartmentsLoading(true);

      const response = await apiRequest<
        DepartmentListResponse | DepartmentOption[]
      >('/departments/', 'GET');

      const departmentList =
        normalizeList<DepartmentOption>(response);

      setDepartments(
        departmentList.filter(
          department =>
            !department.status ||
            department.status === 'ACTIVE'
        )
      );
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : 'Unable to load departments.',
        'error'
      );
    } finally {
      setDepartmentsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDetails();
    loadDepartments();
  }, [loadDetails, loadDepartments]);

  // ==================================================
  // RESET FORM
  // ==================================================

  const resetForm = () => {
    setStageName('');
    setDescription('');
    setSequence(String(stages.length + 1));
    setSelectedDepartment(null);
    setRequiresApproval(false);
    setIsMandatory(true);
    setEstimatedDays('1');
    setErrors({});
    setSelectedStage(null);
  };

  // ==================================================
  // OPEN ADD MODAL
  // ==================================================

  const openAddModal = () => {
    resetForm();
    setModalType('ADD');
  };

  // ==================================================
  // OPEN EDIT MODAL
  // ==================================================

  const openEditModal = (stage: WorkflowStage) => {
    setSelectedStage(stage);

    setStageName(stage.name);
    setDescription(stage.description ?? '');
    setSequence(String(stage.sequence));

    setSelectedDepartment(
      departments.find(
        department =>
          department.id === stage.default_department
      ) ?? null
    );

    setRequiresApproval(stage.requires_approval);
    setIsMandatory(stage.is_mandatory);
    setEstimatedDays(String(stage.estimated_days));

    setErrors({});
    setModalType('EDIT');
  };

  // ==================================================
  // CLOSE MODALS
  // ==================================================

  const closeModal = () => {
    if (saving) return;

    setModalType(null);
    resetForm();
  };

  const closeDepartmentModal = () => {
    setDepartmentModalVisible(false);
    setDepartmentSearch('');
  };

  // ==================================================
  // VALIDATE FORM
  // ==================================================

  const validateForm = () => {
    const nextErrors: Record<string, string> = {};

    if (!stageName.trim()) {
      nextErrors.name = 'Stage name is required.';
    } else if (stageName.trim().length < 2) {
      nextErrors.name =
        'Stage name must contain at least 2 characters.';
    }

    const sequenceValue = Number(sequence);

    if (
      !Number.isInteger(sequenceValue) ||
      sequenceValue < 1
    ) {
      nextErrors.sequence =
        'Enter a valid sequence number.';
    }

    const daysValue = Number(estimatedDays);

    if (
      !Number.isInteger(daysValue) ||
      daysValue < 1
    ) {
      nextErrors.estimatedDays =
        'Estimated days must be at least 1.';
    }

    const duplicateSequence = stages.some(stage => {
      return (
        stage.sequence === sequenceValue &&
        stage.id !== selectedStage?.id
      );
    });

    if (duplicateSequence) {
      nextErrors.sequence =
        'This sequence number is already used.';
    }

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  };

  // ==================================================
  // SAVE STAGE
  // ==================================================

  const handleSaveStage = async () => {
    if (saving || !validateForm()) {
      return;
    }

    const payload: WorkflowStagePayload = {
      template: templateId,
      name: stageName.trim(),
      description: description.trim(),
      sequence: Number(sequence),
      default_department: selectedDepartment?.id ?? null,
      requires_approval: requiresApproval,
      is_mandatory: isMandatory,
      estimated_days: Number(estimatedDays),
    };

    try {
      setSaving(true);

      if (modalType === 'EDIT' && selectedStage) {
        await updateWorkflowStage(
          selectedStage.id,
          payload
        );

        showToast(
          'Workflow stage updated successfully.',
          'success'
        );
      } else {
        await createWorkflowStage(payload);

        showToast(
          'Workflow stage created successfully.',
          'success'
        );
      }

      setModalType(null);
      resetForm();

      await loadDetails(false);
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : 'Unable to save workflow stage.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  // ==================================================
  // DELETE STAGE
  // ==================================================

  const openDeleteModal = (stage: WorkflowStage) => {
    setSelectedStage(stage);
    setModalType('DELETE');
  };

  const handleDeleteStage = async () => {
    if (!selectedStage || saving) return;

    try {
      setSaving(true);

      await deleteWorkflowStage(selectedStage.id);

      showToast(
        'Workflow stage deleted successfully.',
        'success'
      );

      setModalType(null);
      setSelectedStage(null);

      await loadDetails(false);
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : 'Unable to delete workflow stage.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  // ==================================================
  // TEMPLATE STATUS
  // ==================================================

  const handleToggleTemplate = async (value: boolean) => {
    if (!template || saving) return;

    try {
      setSaving(true);

      const updated = await updateWorkflowTemplate(
        templateId,
        {
          code: template.code,
          name: template.name,
          description: template.description,
          is_active: value,
        }
      );

      setTemplate(updated);

      showToast(
        value
          ? 'Template activated successfully.'
          : 'Template deactivated successfully.',
        'success'
      );
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : 'Unable to update template status.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  // ==================================================
  // FILTER DEPARTMENTS
  // ==================================================

  const filteredDepartments = departments.filter(
    department =>
      `${department.name} ${department.code ?? ''}`
        .toLowerCase()
        .includes(departmentSearch.toLowerCase())
  );

  // ==================================================
  // FORM LABEL
  // ==================================================

  const renderLabel = (
    label: string,
    required = false
  ) => (
    <Text style={styles.label}>
      {label}
      {required && (
        <Text style={styles.required}> *</Text>
      )}
    </Text>
  );

  // ==================================================
  // FORM INPUT
  // ==================================================

  const renderInput = (
    value: string,
    onChangeText: (value: string) => void,
    placeholder: string,
    error?: string,
    numeric = false
  ) => (
    <>
      <TextInput
        style={[
          styles.input,
          error ? styles.inputError : null,
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#98A3B5"
        keyboardType={
          numeric ? 'numeric' : 'default'
        }
      />

      {error ? (
        <Text style={styles.errorText}>
          {error}
        </Text>
      ) : null}
    </>
  );

  // ==================================================
  // SWITCH FIELD
  // ==================================================

  const renderSwitch = (
    title: string,
    subtitle: string,
    value: boolean,
    onChange: (value: boolean) => void
  ) => (
    <View style={styles.switchCard}>
      <View style={styles.switchContent}>
        <Text style={styles.switchTitle}>
          {title}
        </Text>

        <Text style={styles.switchDescription}>
          {subtitle}
        </Text>
      </View>

      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{
          false: '#CBD3DF',
          true: '#A9C2FF',
        }}
        thumbColor={
          value ? COLORS.primary : '#FFFFFF'
        }
      />
    </View>
  );

  // ==================================================
  // STATUS BADGE
  // ==================================================

  const renderStatusBadge = (active: boolean) => (
    <View
      style={[
        styles.statusBadge,
        {
          backgroundColor: active
            ? COLORS.greenLight
            : COLORS.redLight,
        },
      ]}
    >
      <Text
        style={[
          styles.statusText,
          {
            color: active
              ? COLORS.green
              : COLORS.red,
          },
        ]}
      >
        {active ? 'ACTIVE' : 'INACTIVE'}
      </Text>
    </View>
  );

  // ==================================================
  // DEPARTMENT SELECTOR
  // ==================================================

  const renderDepartmentSelector = () => (
    <>
      {renderLabel('Default Department')}

      <TouchableOpacity
        style={styles.departmentSelector}
        onPress={() => {
          setDepartmentSearch('');
          setDepartmentModalVisible(true);
        }}
        activeOpacity={0.8}
      >
        <Text
          style={[
            styles.departmentSelectorText,
            !selectedDepartment &&
              styles.placeholderText,
          ]}
        >
          {selectedDepartment?.name ??
            'Select a department'}
        </Text>

        <Text style={styles.dropdownArrow}>
          ▼
        </Text>
      </TouchableOpacity>
    </>
  );

  // ==================================================
  // STAGE FORM MODAL
  // ==================================================

  const renderStageModal = () => (
    <Modal
      visible={
        modalType === 'ADD' ||
        modalType === 'EDIT'
      }
      transparent
      animationType="fade"
      onRequestClose={closeModal}
    >
      <View style={styles.modalBackdrop}>
        <View style={styles.modalCard}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.modalTitle}>
              {modalType === 'EDIT'
                ? 'Edit Workflow Stage'
                : 'Add Workflow Stage'}
            </Text>

            <Text style={styles.modalDescription}>
              Configure the stage information and execution requirements.
            </Text>

            {renderLabel('Stage Name', true)}

            {renderInput(
              stageName,
              setStageName,
              'Example: Requirement Analysis',
              errors.name
            )}

            {renderLabel('Description')}

            <TextInput
              style={[
                styles.input,
                styles.textArea,
              ]}
              value={description}
              onChangeText={setDescription}
              placeholder="Enter stage description"
              placeholderTextColor="#98A3B5"
              multiline
              textAlignVertical="top"
            />

            {renderLabel('Sequence Number', true)}

            {renderInput(
              sequence,
              setSequence,
              'Example: 1',
              errors.sequence,
              true
            )}

            {renderDepartmentSelector()}

            {renderLabel('Estimated Days', true)}

            {renderInput(
              estimatedDays,
              setEstimatedDays,
              'Example: 5',
              errors.estimatedDays,
              true
            )}

            {renderSwitch(
              'Approval Required',
              'This stage must be reviewed and approved.',
              requiresApproval,
              setRequiresApproval
            )}

            {renderSwitch(
              'Mandatory Stage',
              'This stage must be completed before the workflow can finish.',
              isMandatory,
              setIsMandatory
            )}

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={closeModal}
                disabled={saving}
              >
                <Text style={styles.cancelButtonText}>
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.saveButton}
                onPress={handleSaveStage}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <Text style={styles.confirmButtonText}>
                    {modalType === 'EDIT'
                      ? 'Save Changes'
                      : 'Add Stage'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );

  // ==================================================
  // DEPARTMENT SELECTION MODAL
  // ==================================================

  const renderDepartmentModal = () => (
    <Modal
      visible={departmentModalVisible}
      transparent
      animationType="fade"
      onRequestClose={closeDepartmentModal}
    >
      <View style={styles.modalBackdrop}>
        <View style={styles.departmentModal}>
          <Text style={styles.modalTitle}>
            Select Department
          </Text>

          <Text style={styles.modalDescription}>
            Choose the default department responsible for this stage.
          </Text>

          <TextInput
            style={styles.input}
            value={departmentSearch}
            onChangeText={setDepartmentSearch}
            placeholder="Search departments..."
            placeholderTextColor="#98A3B5"
          />

          {departmentsLoading ? (
            <ActivityIndicator
              size="large"
              color={COLORS.primary}
              style={styles.departmentLoader}
            />
          ) : (
            <ScrollView
              style={styles.departmentList}
              keyboardShouldPersistTaps="handled"
            >
              <TouchableOpacity
                style={styles.departmentOption}
                onPress={() => {
                  setSelectedDepartment(null);
                  closeDepartmentModal();
                }}
              >
                <Text style={styles.departmentOptionName}>
                  No default department
                </Text>

                {!selectedDepartment && (
                  <Text style={styles.selectedIndicator}>
                    Selected
                  </Text>
                )}
              </TouchableOpacity>

              {filteredDepartments.map(department => (
                <TouchableOpacity
                  key={department.id}
                  style={styles.departmentOption}
                  onPress={() => {
                    setSelectedDepartment(department);
                    closeDepartmentModal();
                  }}
                >
                  <View style={styles.departmentOptionContent}>
                    <Text style={styles.departmentOptionName}>
                      {department.name}
                    </Text>

                    {department.code ? (
                      <Text style={styles.departmentOptionCode}>
                        {department.code}
                      </Text>
                    ) : null}
                  </View>

                  {selectedDepartment?.id === department.id ? (
                    <Text style={styles.selectedIndicator}>
                      Selected
                    </Text>
                  ) : null}
                </TouchableOpacity>
              ))}

              {filteredDepartments.length === 0 &&
                !departmentsLoading && (
                  <Text style={styles.noDepartments}>
                    No departments found.
                  </Text>
                )}
            </ScrollView>
          )}

          <TouchableOpacity
            style={styles.cancelDepartmentButton}
            onPress={closeDepartmentModal}
          >
            <Text style={styles.cancelButtonText}>
              Close
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  // ==================================================
  // DELETE CONFIRMATION MODAL
  // ==================================================

  const renderDeleteModal = () => (
    <Modal
      visible={modalType === 'DELETE'}
      transparent
      animationType="fade"
      onRequestClose={closeModal}
    >
      <View style={styles.modalBackdrop}>
        <View style={styles.confirmModal}>
          <View style={styles.deleteIcon}>
            <Text style={styles.deleteIconText}>
              !
            </Text>
          </View>

          <Text style={styles.modalTitle}>
            Delete Workflow Stage?
          </Text>

          <Text style={styles.modalDescription}>
            Are you sure you want to delete
            {' '}
            <Text style={styles.boldText}>
              {selectedStage?.name}
            </Text>
            ? This operation may be blocked if an existing
            workflow uses this stage.
          </Text>

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={closeModal}
              disabled={saving}
            >
              <Text style={styles.cancelButtonText}>
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.deleteConfirmButton}
              onPress={handleDeleteStage}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.confirmButtonText}>
                  Delete
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  // ==================================================
  // STAGE CARD
  // ==================================================

  const renderStageCard = (stage: WorkflowStage) => (
    <View
      key={stage.id}
      style={styles.stageCard}
    >
      <View style={styles.stageHeader}>
        <View style={styles.sequenceCircle}>
          <Text style={styles.sequenceText}>
            {stage.sequence}
          </Text>
        </View>

        <View style={styles.stageHeading}>
          <Text style={styles.stageName}>
            {stage.name}
          </Text>

          <Text style={styles.stageDepartment}>
            {stage.department_name ||
              'No default department'}
          </Text>
        </View>

        <View style={styles.stageActions}>
          <TouchableOpacity
            style={styles.editButton}
            onPress={() => openEditModal(stage)}
          >
            <Text style={styles.editButtonText}>
              Edit
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => openDeleteModal(stage)}
          >
            <Text style={styles.deleteButtonText}>
              Delete
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {stage.description ? (
        <Text style={styles.stageDescription}>
          {stage.description}
        </Text>
      ) : null}

      <View style={styles.stageMeta}>
        <View style={styles.metaItem}>
          <Text style={styles.metaLabel}>
            ESTIMATED TIME
          </Text>

          <Text style={styles.metaValue}>
            {stage.estimated_days} days
          </Text>
        </View>

        <View style={styles.metaItem}>
          <Text style={styles.metaLabel}>
            APPROVAL
          </Text>

          <Text style={styles.metaValue}>
            {stage.requires_approval
              ? 'Required'
              : 'Not required'}
          </Text>
        </View>

        <View style={styles.metaItem}>
          <Text style={styles.metaLabel}>
            REQUIREMENT
          </Text>

          <Text style={styles.metaValue}>
            {stage.is_mandatory
              ? 'Mandatory'
              : 'Optional'}
          </Text>
        </View>
      </View>
    </View>
  );

  // ==================================================
  // LOADING SCREEN
  // ==================================================

  if (loading) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator
          size="large"
          color={COLORS.primary}
        />

        <Text style={styles.loadingText}>
          Loading template details...
        </Text>
      </View>
    );
  }

  // ==================================================
  // NOT FOUND SCREEN
  // ==================================================

  if (!template) {
    return (
      <View style={styles.loadingScreen}>
        <Text style={styles.emptyTitle}>
          Template not found
        </Text>

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>
            Go Back
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ==================================================
  // MAIN UI
  // ==================================================

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* BACK BUTTON */}

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>
            {'<'} Back to Templates
          </Text>
        </TouchableOpacity>

        {/* TEMPLATE HEADER */}

        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View style={styles.headerIcon}>
              <Text style={styles.headerIconText}>
                W
              </Text>
            </View>

            {renderStatusBadge(template.is_active)}
          </View>

          <Text style={styles.pageTitle}>
            {template.name}
          </Text>

          <Text style={styles.templateCode}>
            {template.code}
          </Text>

          <Text style={styles.pageDescription}>
            {template.description ||
              'No description provided.'}
          </Text>
        </View>

        {/* TEMPLATE SETTINGS */}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Template Settings
          </Text>

          <View style={styles.settingRow}>
            <View style={styles.settingContent}>
              <Text style={styles.settingTitle}>
                Template Availability
              </Text>

              <Text style={styles.settingDescription}>
                Control whether this template can be used for new workflows.
              </Text>
            </View>

            <Switch
              value={template.is_active}
              onValueChange={handleToggleTemplate}
              disabled={saving}
              trackColor={{
                false: '#CBD3DF',
                true: '#A9C2FF',
              }}
              thumbColor={
                template.is_active
                  ? COLORS.primary
                  : '#FFFFFF'
              }
            />
          </View>
        </View>

        {/* STATISTICS */}

        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>
              {stages.length}
            </Text>

            <Text style={styles.statLabel}>
              Total Stages
            </Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statValue}>
              {stages.filter(
                stage => stage.is_mandatory
              ).length}
            </Text>

            <Text style={styles.statLabel}>
              Mandatory
            </Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statValue}>
              {stages.filter(
                stage => stage.requires_approval
              ).length}
            </Text>

            <Text style={styles.statLabel}>
              Approval Required
            </Text>
          </View>
        </View>

        {/* STAGE HEADER */}

        <View style={styles.stagesHeader}>
          <View style={styles.stagesHeaderText}>
            <Text style={styles.sectionTitle}>
              Workflow Stages
            </Text>

            <Text style={styles.sectionSubtitle}>
              Configure the order and requirements of each stage.
            </Text>
          </View>

          <TouchableOpacity
            style={styles.addButton}
            onPress={openAddModal}
          >
            <Text style={styles.addButtonText}>
              + Add Stage
            </Text>
          </TouchableOpacity>
        </View>

        {/* STAGE LIST */}

        {stages.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>
              No stages configured
            </Text>

            <Text style={styles.emptyDescription}>
              Add the first stage to define how this workflow should proceed.
            </Text>

            <TouchableOpacity
              style={styles.emptyButton}
              onPress={openAddModal}
            >
              <Text style={styles.emptyButtonText}>
                Add First Stage
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.stageList}>
            {stages.map(renderStageCard)}
          </View>
        )}

        <View style={styles.bottomSpacing} />
      </ScrollView>

      {/* MODALS */}

      {renderStageModal()}
      {renderDepartmentModal()}
      {renderDeleteModal()}
    </View>
  );
}

// ======================================================
// STYLES
// ======================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  scrollContent: {
    padding: 20,
    paddingBottom: 40,
    maxWidth: 950,
    width: '100%',
    alignSelf: 'center',
  },

  loadingScreen: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },

  loadingText: {
    color: COLORS.secondary,
    fontSize: 12,
    marginTop: 12,
  },

  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 10,
    marginBottom: 16,
  },

  backButtonText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '700',
  },

  header: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 19,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 17,
  },

  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },

  headerIcon: {
    width: 46,
    height: 46,
    borderRadius: 13,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerIconText: {
    color: COLORS.primary,
    fontSize: 21,
    fontWeight: '800',
  },

  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
  },

  statusText: {
    fontSize: 9,
    fontWeight: '800',
  },

  pageTitle: {
    color: COLORS.navy,
    fontSize: 21,
    fontWeight: '800',
  },

  templateCode: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 7,
  },

  pageDescription: {
    color: COLORS.secondary,
    fontSize: 11,
    lineHeight: 18,
    marginTop: 12,
  },

  card: {
    backgroundColor: COLORS.white,
    borderRadius: 15,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 17,
  },

  sectionTitle: {
    color: COLORS.navy,
    fontSize: 16,
    fontWeight: '800',
  },

  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    gap: 15,
  },

  settingContent: {
    flex: 1,
  },

  settingTitle: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: '700',
  },

  settingDescription: {
    color: COLORS.secondary,
    fontSize: 10,
    lineHeight: 16,
    marginTop: 5,
  },

  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 25,
  },

  statCard: {
    flex: 1,
    minWidth: 95,
    backgroundColor: COLORS.white,
    borderRadius: 13,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  statValue: {
    color: COLORS.navy,
    fontSize: 21,
    fontWeight: '800',
  },

  statLabel: {
    color: COLORS.secondary,
    fontSize: 9,
    marginTop: 6,
  },

  stagesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 17,
  },

  stagesHeaderText: {
    flex: 1,
    minWidth: 180,
  },

  sectionSubtitle: {
    color: COLORS.secondary,
    fontSize: 10,
    lineHeight: 16,
    marginTop: 6,
  },

  addButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 9,
  },

  addButtonText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '800',
  },

  stageList: {
    gap: 12,
  },

  stageCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 15,
  },

  stageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },

  sequenceCircle: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  sequenceText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '800',
  },

  stageHeading: {
    flex: 1,
    minWidth: 100,
  },

  stageName: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: '800',
  },

  stageDepartment: {
    color: COLORS.secondary,
    fontSize: 9,
    marginTop: 5,
  },

  stageActions: {
    flexDirection: 'row',
    gap: 6,
  },

  editButton: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 7,
  },

  editButtonText: {
    color: COLORS.primary,
    fontSize: 9,
    fontWeight: '800',
  },

  deleteButton: {
    backgroundColor: COLORS.redLight,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 7,
  },

  deleteButtonText: {
    color: COLORS.red,
    fontSize: 9,
    fontWeight: '800',
  },

  stageDescription: {
    color: COLORS.secondary,
    fontSize: 10,
    lineHeight: 17,
    marginTop: 14,
  },

  stageMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 18,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 15,
    paddingTop: 13,
  },

  metaItem: {
    minWidth: 85,
  },

  metaLabel: {
    color: COLORS.secondary,
    fontSize: 8,
    fontWeight: '800',
    marginBottom: 6,
  },

  metaValue: {
    color: COLORS.navy,
    fontSize: 10,
    fontWeight: '700',
  },

  emptyCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 15,
    padding: 25,
    alignItems: 'center',
  },

  emptyTitle: {
    color: COLORS.navy,
    fontSize: 14,
    fontWeight: '800',
  },

  emptyDescription: {
    color: COLORS.secondary,
    fontSize: 11,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 8,
  },

  emptyButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 9,
    marginTop: 18,
  },

  emptyButtonText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '800',
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(20,35,60,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },

  modalCard: {
    backgroundColor: COLORS.white,
    borderRadius: 17,
    padding: 20,
    width: '100%',
    maxWidth: 520,
    maxHeight: '90%',
  },

  departmentModal: {
    width: '100%',
    maxWidth: 450,
    maxHeight: '80%',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 20,
  },

  confirmModal: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: COLORS.white,
    borderRadius: 17,
    padding: 22,
  },

  modalTitle: {
    color: COLORS.navy,
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 8,
  },

  modalDescription: {
    color: COLORS.secondary,
    fontSize: 11,
    lineHeight: 18,
    marginBottom: 14,
  },

  label: {
    color: COLORS.navy,
    fontSize: 10,
    fontWeight: '700',
    marginTop: 14,
    marginBottom: 8,
  },

  required: {
    color: COLORS.red,
  },

  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 9,
    minHeight: 43,
    paddingHorizontal: 12,
    color: COLORS.navy,
    fontSize: 11,
  },

  inputError: {
    borderColor: COLORS.red,
  },

  textArea: {
    minHeight: 80,
    paddingTop: 11,
    textAlignVertical: 'top',
  },

  errorText: {
    color: COLORS.red,
    fontSize: 9,
    marginTop: 5,
  },

  switchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F7F9FD',
    padding: 13,
    borderRadius: 10,
    marginTop: 13,
    gap: 12,
  },

  switchContent: {
    flex: 1,
  },

  switchTitle: {
    color: COLORS.navy,
    fontSize: 11,
    fontWeight: '800',
  },

  switchDescription: {
    color: COLORS.secondary,
    fontSize: 9,
    lineHeight: 15,
    marginTop: 5,
  },

  departmentSelector: {
    minHeight: 45,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 9,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.white,
  },

  departmentSelectorText: {
    color: COLORS.navy,
    fontSize: 11,
  },

  placeholderText: {
    color: '#98A3B5',
  },

  dropdownArrow: {
    color: COLORS.secondary,
    fontSize: 10,
  },

  departmentList: {
    maxHeight: 300,
    marginTop: 12,
  },

  departmentLoader: {
    marginVertical: 25,
  },

  departmentOption: {
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },

  departmentOptionContent: {
    flex: 1,
  },

  departmentOptionName: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: '700',
  },

  departmentOptionCode: {
    color: COLORS.secondary,
    fontSize: 9,
    marginTop: 4,
  },

  selectedIndicator: {
    color: COLORS.green,
    fontSize: 10,
    fontWeight: '700',
  },

  noDepartments: {
    color: COLORS.secondary,
    fontSize: 11,
    textAlign: 'center',
    padding: 25,
  },

  cancelDepartmentButton: {
    marginTop: 15,
    minHeight: 42,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },

  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 23,
    marginBottom: 5,
  },

  cancelButton: {
    flex: 1,
    minHeight: 43,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },

  cancelButtonText: {
    color: COLORS.secondary,
    fontSize: 10,
    fontWeight: '700',
  },

  saveButton: {
    flex: 1,
    minHeight: 43,
    backgroundColor: COLORS.primary,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },

  deleteConfirmButton: {
    flex: 1,
    minHeight: 43,
    backgroundColor: COLORS.red,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },

  confirmButtonText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '800',
  },

  deleteIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: COLORS.redLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
  },

  deleteIconText: {
    color: COLORS.red,
    fontSize: 21,
    fontWeight: '800',
  },

  boldText: {
    color: COLORS.navy,
    fontWeight: '800',
  },

  bottomSpacing: {
    height: 30,
  },
});