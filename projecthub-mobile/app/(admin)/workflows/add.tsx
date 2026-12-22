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

import { useRouter } from 'expo-router';

import { apiRequest } from '../../../services/api';

import {
  createProjectWorkflow,
  getWorkflowTemplates,
} from '../../../services/workflowService';

import type {
  ProjectWorkflowPayload,
  WorkflowTemplate,
  WorkflowListResponse,
} from '../../../types/workflow';

import { useToast } from '../../../components/ToastProvider';

const COLORS = {
  background: '#F5F8FD',
  white: '#FFFFFF',
  primary: '#356AE6',
  primaryLight: '#EAF0FF',
  navy: '#172B4D',
  secondary: '#66758F',
  border: '#E5EAF2',
  red: '#D94B55',
  green: '#15966B',
};

interface ProjectOption {
  id: number;
  project_name: string;
  project_code: string;
  status: string;
}

type SelectionType = 'PROJECT' | 'TEMPLATE' | null;

const normalizeList = <T,>(
  response: T[] | WorkflowListResponse<T>
): T[] => {
  if (Array.isArray(response)) {
    return response;
  }

  return response?.results ?? [];
};

export default function AddWorkflowScreen() {
  const router = useRouter();
  const { showToast } = useToast();

  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [templates, setTemplates] = useState<WorkflowTemplate[]>([]);

  const [selectedProject, setSelectedProject] =
    useState<ProjectOption | null>(null);

  const [selectedTemplate, setSelectedTemplate] =
    useState<WorkflowTemplate | null>(null);

  const [title, setTitle] = useState('');
  const [startDate, setStartDate] = useState('');
  const [targetEndDate, setTargetEndDate] = useState('');

  const [selectionType, setSelectionType] =
    useState<SelectionType>(null);

  const [loadingOptions, setLoadingOptions] = useState(true);
  const [saving, setSaving] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});

  const loadOptions = useCallback(async () => {
    try {
      setLoadingOptions(true);

      const [projectResponse, templateResponse] = await Promise.all([
        apiRequest<
          ProjectOption[] | WorkflowListResponse<ProjectOption>
        >('/projects/', 'GET'),

        getWorkflowTemplates('', true),
      ]);

      const projectList = normalizeList(projectResponse);

      setProjects(
        projectList.filter(
          project =>
            project.status !== 'COMPLETED' &&
            project.status !== 'CANCELLED'
        )
      );

      setTemplates(normalizeList(templateResponse));

    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to load projects and workflow templates.';

      showToast(message, 'error');

    } finally {
      setLoadingOptions(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadOptions();
  }, [loadOptions]);

  const validateForm = () => {
    const nextErrors: Record<string, string> = {};

    if (!selectedProject) {
      nextErrors.project = 'Please select a project.';
    }

    if (!selectedTemplate) {
      nextErrors.template = 'Please select a workflow template.';
    }

    if (!title.trim()) {
      nextErrors.title = 'Workflow title is required.';
    } else if (title.trim().length < 3) {
      nextErrors.title = 'Enter at least 3 characters.';
    }

    const datePattern = /^\d{4}-\d{2}-\d{2}$/;

    if (startDate && !datePattern.test(startDate)) {
      nextErrors.startDate = 'Use YYYY-MM-DD format.';
    }

    if (targetEndDate && !datePattern.test(targetEndDate)) {
      nextErrors.targetEndDate = 'Use YYYY-MM-DD format.';
    }

    if (
      startDate &&
      targetEndDate &&
      datePattern.test(startDate) &&
      datePattern.test(targetEndDate) &&
      targetEndDate < startDate
    ) {
      nextErrors.targetEndDate =
        'Target end date cannot be before the start date.';
    }

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  };

  const handleCreate = async () => {
    if (!validateForm()) {
      showToast('Please correct the highlighted fields.', 'error');
      return;
    }

    if (!selectedProject || !selectedTemplate) {
      return;
    }

    const payload: ProjectWorkflowPayload = {
      project: selectedProject.id,
      template: selectedTemplate.id,
      title: title.trim(),
      start_date: startDate || null,
      target_end_date: targetEndDate || null,
    };

    try {
      setSaving(true);

      const workflow = await createProjectWorkflow(payload);

      showToast('Workflow created successfully.', 'success');

      router.replace(
        `/(admin)/workflows/${workflow.id}` as any
      );

    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to create workflow.';

      showToast(message, 'error');

    } finally {
      setSaving(false);
    }
  };

  const openSelection = (type: SelectionType) => {
    setSelectionType(type);
  };

  const closeSelection = () => {
    setSelectionType(null);
  };

  const selectProject = (project: ProjectOption) => {
    setSelectedProject(project);
    setErrors(previous => ({ ...previous, project: '' }));
    closeSelection();
  };

  const selectTemplate = (template: WorkflowTemplate) => {
    setSelectedTemplate(template);
    setErrors(previous => ({ ...previous, template: '' }));
    closeSelection();
  };

  const renderFieldLabel = (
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

  const renderSelectionModal = () => {
    const isProject = selectionType === 'PROJECT';

    const options = isProject ? projects : templates;

    return (
      <Modal
        visible={selectionType !== null}
        transparent
        animationType="fade"
        onRequestClose={closeSelection}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {isProject ? 'Select Project' : 'Select Workflow Template'}
              </Text>

              <TouchableOpacity onPress={closeSelection}>
                <Text style={styles.modalClose}>Close</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.modalList}
              keyboardShouldPersistTaps="handled"
            >
              {options.length === 0 ? (
                <Text style={styles.noOptions}>
                  No available options found.
                </Text>
              ) : (
                options.map(option => {
                  const id = option.id;

                  const name = isProject
                    ? (option as ProjectOption).project_name
                    : (option as WorkflowTemplate).name;

                  const subtitle = isProject
                    ? (option as ProjectOption).project_code
                    : (option as WorkflowTemplate).code;

                  return (
                    <TouchableOpacity
                      key={id}
                      style={styles.optionCard}
                      onPress={() => {
                        if (isProject) {
                          selectProject(option as ProjectOption);
                        } else {
                          selectTemplate(option as WorkflowTemplate);
                        }
                      }}
                    >
                      <View style={styles.optionIcon}>
                        <Text style={styles.optionIconText}>
                          {isProject ? 'P' : 'W'}
                        </Text>
                      </View>

                      <View style={styles.optionContent}>
                        <Text style={styles.optionName}>
                          {name}
                        </Text>

                        <Text style={styles.optionSubtitle}>
                          {subtitle}
                        </Text>
                      </View>

                      <Text style={styles.optionArrow}>
                        {'>'}
                      </Text>
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    );
  };

  if (loadingOptions) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator
          size="large"
          color={COLORS.primary}
        />

        <Text style={styles.loadingText}>
          Loading workflow options...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        {/* HEADER */}

        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Text style={styles.backText}>
              {'<'} Back
            </Text>
          </TouchableOpacity>

          <Text style={styles.pageTitle}>
            Create Workflow
          </Text>

          <Text style={styles.pageSubtitle}>
            Configure a new project workflow.
          </Text>
        </View>

        {/* FORM CARD */}

        <View style={styles.formCard}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              Workflow Information
            </Text>

            <Text style={styles.sectionDescription}>
              Enter the basic details below.
            </Text>
          </View>

          {/* PROJECT */}

          {renderFieldLabel('Project', true)}

          <TouchableOpacity
            style={[
              styles.selectionInput,
              errors.project ? styles.inputError : null,
            ]}
            onPress={() => openSelection('PROJECT')}
          >
            <Text
              style={[
                styles.selectionText,
                !selectedProject && styles.placeholder,
              ]}
            >
              {selectedProject
                ? `${selectedProject.project_name} (${selectedProject.project_code})`
                : 'Select a project'}
            </Text>

            <Text style={styles.dropdownArrow}>
              {'⌄'}
            </Text>
          </TouchableOpacity>

          {errors.project ? (
            <Text style={styles.errorText}>
              {errors.project}
            </Text>
          ) : null}

          {/* TEMPLATE */}

          {renderFieldLabel('Workflow Template', true)}

          <TouchableOpacity
            style={[
              styles.selectionInput,
              errors.template ? styles.inputError : null,
            ]}
            onPress={() => openSelection('TEMPLATE')}
          >
            <Text
              style={[
                styles.selectionText,
                !selectedTemplate && styles.placeholder,
              ]}
            >
              {selectedTemplate
                ? `${selectedTemplate.name} (${selectedTemplate.code})`
                : 'Select a workflow template'}
            </Text>

            <Text style={styles.dropdownArrow}>
              {'⌄'}
            </Text>
          </TouchableOpacity>

          {errors.template ? (
            <Text style={styles.errorText}>
              {errors.template}
            </Text>
          ) : null}

          {/* TEMPLATE PREVIEW */}

          {selectedTemplate && (
            <View style={styles.templatePreview}>
              <Text style={styles.previewTitle}>
                Template Preview
              </Text>

              <Text style={styles.previewDescription}>
                {selectedTemplate.description ||
                  'No template description available.'}
              </Text>

              <Text style={styles.previewStages}>
                {selectedTemplate.stage_count} configured stages
              </Text>
            </View>
          )}

          {/* TITLE */}

          {renderFieldLabel('Workflow Title', true)}

          <TextInput
            style={[
              styles.textInput,
              errors.title ? styles.inputError : null,
            ]}
            placeholder="Enter workflow title"
            placeholderTextColor="#9AA6B8"
            value={title}
            onChangeText={value => {
              setTitle(value);
              setErrors(previous => ({
                ...previous,
                title: '',
              }));
            }}
            maxLength={200}
          />

          {errors.title ? (
            <Text style={styles.errorText}>
              {errors.title}
            </Text>
          ) : null}

          {/* START DATE */}

          {renderFieldLabel('Start Date')}

          <TextInput
            style={[
              styles.textInput,
              errors.startDate ? styles.inputError : null,
            ]}
            placeholder="YYYY-MM-DD"
            placeholderTextColor="#9AA6B8"
            value={startDate}
            onChangeText={value => {
              setStartDate(value);
              setErrors(previous => ({
                ...previous,
                startDate: '',
              }));
            }}
            keyboardType="numbers-and-punctuation"
            maxLength={10}
          />

          {errors.startDate ? (
            <Text style={styles.errorText}>
              {errors.startDate}
            </Text>
          ) : null}

          {/* TARGET END DATE */}

          {renderFieldLabel('Target End Date')}

          <TextInput
            style={[
              styles.textInput,
              errors.targetEndDate ? styles.inputError : null,
            ]}
            placeholder="YYYY-MM-DD"
            placeholderTextColor="#9AA6B8"
            value={targetEndDate}
            onChangeText={value => {
              setTargetEndDate(value);
              setErrors(previous => ({
                ...previous,
                targetEndDate: '',
              }));
            }}
            keyboardType="numbers-and-punctuation"
            maxLength={10}
          />

          {errors.targetEndDate ? (
            <Text style={styles.errorText}>
              {errors.targetEndDate}
            </Text>
          ) : null}

          {/* STATUS INFORMATION */}

          <View style={styles.statusInfo}>
            <View style={styles.statusDot} />

            <View style={styles.statusContent}>
              <Text style={styles.statusInfoTitle}>
                Initial Workflow Status
              </Text>

              <Text style={styles.statusInfoValue}>
                DRAFT
              </Text>
            </View>
          </View>

          {/* ACTION BUTTONS */}

          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => router.back()}
              disabled={saving}
            >
              <Text style={styles.cancelButtonText}>
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.submitButton,
                saving && styles.disabledButton,
              ]}
              onPress={handleCreate}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator
                  color={COLORS.white}
                  size="small"
                />
              ) : (
                <Text style={styles.submitButtonText}>
                  Create Workflow
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.bottomSpacing} />
      </ScrollView>

      {renderSelectionModal()}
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
  },

  loadingScreen: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },

  loadingText: {
    color: COLORS.secondary,
    fontSize: 13,
    marginTop: 14,
  },

  header: {
    marginBottom: 22,
  },

  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingRight: 15,
    marginBottom: 13,
  },

  backText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '700',
  },

  pageTitle: {
    color: COLORS.navy,
    fontSize: 24,
    fontWeight: '800',
  },

  pageSubtitle: {
    color: COLORS.secondary,
    fontSize: 13,
    marginTop: 7,
  },

  formCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 2,
  },

  sectionHeader: {
    marginBottom: 22,
  },

  sectionTitle: {
    color: COLORS.navy,
    fontSize: 18,
    fontWeight: '800',
  },

  sectionDescription: {
    color: COLORS.secondary,
    fontSize: 12,
    marginTop: 6,
  },

  label: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 9,
    marginTop: 17,
  },

  required: {
    color: COLORS.red,
  },

  selectionInput: {
    minHeight: 49,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.white,
  },

  selectionText: {
    flex: 1,
    color: COLORS.navy,
    fontSize: 12,
    paddingRight: 10,
  },

  placeholder: {
    color: '#9AA6B8',
  },

  dropdownArrow: {
    color: COLORS.secondary,
    fontSize: 20,
  },

  textInput: {
    minHeight: 49,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    paddingHorizontal: 13,
    color: COLORS.navy,
    fontSize: 13,
    backgroundColor: COLORS.white,
  },

  inputError: {
    borderColor: COLORS.red,
  },

  errorText: {
    color: COLORS.red,
    fontSize: 11,
    marginTop: 6,
  },

  templatePreview: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: 11,
    padding: 13,
    marginTop: 12,
  },

  previewTitle: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: '800',
  },

  previewDescription: {
    color: COLORS.secondary,
    fontSize: 11,
    marginTop: 6,
    lineHeight: 17,
  },

  previewStages: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 9,
  },

  statusInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F4F7FC',
    borderRadius: 11,
    padding: 14,
    marginTop: 24,
  },

  statusDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
    marginRight: 12,
  },

  statusContent: {
    flex: 1,
  },

  statusInfoTitle: {
    color: COLORS.secondary,
    fontSize: 10,
  },

  statusInfoValue: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '800',
    marginTop: 4,
  },

  actions: {
    flexDirection: 'row',
    gap: 11,
    marginTop: 25,
  },

  cancelButton: {
    flex: 1,
    minHeight: 48,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },

  cancelButtonText: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '700',
  },

  submitButton: {
    flex: 1.5,
    minHeight: 48,
    backgroundColor: COLORS.primary,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },

  submitButtonText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },

  disabledButton: {
    opacity: 0.65,
  },

  bottomSpacing: {
    height: 25,
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(20,35,60,0.45)',
    justifyContent: 'center',
    padding: 20,
  },

  modalCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    maxHeight: '75%',
    padding: 18,
  },

  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 17,
  },

  modalTitle: {
    color: COLORS.navy,
    fontSize: 16,
    fontWeight: '800',
    flex: 1,
  },

  modalClose: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '700',
    paddingLeft: 10,
  },

  modalList: {
    maxHeight: 430,
  },

  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    marginBottom: 10,
  },

  optionIcon: {
    width: 37,
    height: 37,
    borderRadius: 10,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },

  optionIconText: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: '800',
  },

  optionContent: {
    flex: 1,
  },

  optionName: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: '700',
  },

  optionSubtitle: {
    color: COLORS.secondary,
    fontSize: 10,
    marginTop: 5,
  },

  optionArrow: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: '700',
  },

  noOptions: {
    textAlign: 'center',
    color: COLORS.secondary,
    paddingVertical: 35,
    fontSize: 13,
  },
});