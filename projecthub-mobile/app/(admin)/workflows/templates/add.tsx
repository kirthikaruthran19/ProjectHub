import React, { useState } from 'react';

import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { useRouter } from 'expo-router';

import { createWorkflowTemplate } from '../../../../services/workflowService';

import type {
  WorkflowTemplatePayload,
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
};

// ======================================================
// COMPONENT
// ======================================================

export default function AddWorkflowTemplateScreen() {
  const router = useRouter();

  const { showToast } = useToast();

  // ==================================================
  // FORM STATE
  // ==================================================

  const [code, setCode] = useState('');

  const [name, setName] = useState('');

  const [description, setDescription] = useState('');

  const [isActive, setIsActive] = useState(true);

  const [saving, setSaving] = useState(false);

  const [errors, setErrors] = useState<{
    code?: string;
    name?: string;
  }>({});

  // ==================================================
  // VALIDATION
  // ==================================================

  const validateForm = (): boolean => {
    const newErrors: {
      code?: string;
      name?: string;
    } = {};

    const normalizedCode = code.trim().toUpperCase();

    const normalizedName = name.trim();

    if (!normalizedCode) {
      newErrors.code = 'Template code is required.';
    } else if (
      !/^[A-Z0-9_-]+$/.test(normalizedCode)
    ) {
      newErrors.code =
        'Use only uppercase letters, numbers, hyphens and underscores.';
    } else if (normalizedCode.length < 3) {
      newErrors.code =
        'Template code must contain at least 3 characters.';
    }

    if (!normalizedName) {
      newErrors.name = 'Template name is required.';
    } else if (normalizedName.length < 3) {
      newErrors.name =
        'Template name must contain at least 3 characters.';
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  // ==================================================
  // CREATE TEMPLATE
  // ==================================================

  const handleCreateTemplate = async () => {
    if (saving) {
      return;
    }

    if (!validateForm()) {
      return;
    }

    const payload: WorkflowTemplatePayload = {
      code: code.trim().toUpperCase(),
      name: name.trim(),
      description: description.trim(),
      is_active: isActive,
    };

    try {
      setSaving(true);

      const response = await createWorkflowTemplate(payload);

      showToast(
        'Workflow template created successfully.',
        'success'
      );

      // Open the newly created template.
      if (response?.id) {
        router.replace(
          `/(admin)/workflows/templates/${response.id}` as never
        );
      } else {
        router.replace(
          '/(admin)/workflows/templates' as never
        );
      }

    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : 'Unable to create workflow template.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  // ==================================================
  // INPUT COMPONENT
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
  // MAIN UI
  // ==================================================

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={
        Platform.OS === 'ios'
          ? 'padding'
          : undefined
      }
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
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

        {/* PAGE HEADER */}

        <View style={styles.header}>
          <View style={styles.headerIcon}>
            <Text style={styles.headerIconText}>
              W
            </Text>
          </View>

          <Text style={styles.pageTitle}>
            Create Workflow Template
          </Text>

          <Text style={styles.pageSubtitle}>
            Define a reusable workflow structure for your projects.
          </Text>
        </View>

        {/* FORM CARD */}

        <View style={styles.formCard}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              Template Information
            </Text>

            <Text style={styles.sectionDescription}>
              Enter the basic details of your workflow template.
            </Text>
          </View>

          {/* TEMPLATE CODE */}

          {renderLabel('Template Code', true)}

          <TextInput
            style={[
              styles.input,
              errors.code ? styles.inputError : null,
            ]}
            value={code}
            onChangeText={value => {
              setCode(value.toUpperCase());

              setErrors(previous => ({
                ...previous,
                code: undefined,
              }));
            }}
            placeholder="Example: SOFTWARE_DEV"
            placeholderTextColor="#98A3B5"
            autoCapitalize="characters"
            maxLength={50}
          />

          {errors.code ? (
            <Text style={styles.errorText}>
              {errors.code}
            </Text>
          ) : (
            <Text style={styles.helperText}>
              Unique identifier for this workflow template.
            </Text>
          )}

          {/* TEMPLATE NAME */}

          {renderLabel('Template Name', true)}

          <TextInput
            style={[
              styles.input,
              errors.name ? styles.inputError : null,
            ]}
            value={name}
            onChangeText={value => {
              setName(value);

              setErrors(previous => ({
                ...previous,
                name: undefined,
              }));
            }}
            placeholder="Example: Software Development Workflow"
            placeholderTextColor="#98A3B5"
            maxLength={200}
          />

          {errors.name ? (
            <Text style={styles.errorText}>
              {errors.name}
            </Text>
          ) : null}

          {/* DESCRIPTION */}

          {renderLabel('Description')}

          <TextInput
            style={[
              styles.input,
              styles.textArea,
            ]}
            value={description}
            onChangeText={setDescription}
            placeholder="Describe the purpose and usage of this workflow..."
            placeholderTextColor="#98A3B5"
            multiline
            textAlignVertical="top"
            maxLength={2000}
          />

          <Text style={styles.characterCount}>
            {description.length}/2000
          </Text>

          {/* STATUS */}

          <View style={styles.statusCard}>
            <View style={styles.statusContent}>
              <Text style={styles.statusTitle}>
                Template Status
              </Text>

              <Text style={styles.statusDescription}>
                {isActive
                  ? 'This template is available for project workflows.'
                  : 'This template will not be available for new workflows.'}
              </Text>

              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor: isActive
                      ? COLORS.greenLight
                      : COLORS.redLight,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusBadgeText,
                    {
                      color: isActive
                        ? COLORS.green
                        : COLORS.red,
                    },
                  ]}
                >
                  {isActive ? 'ACTIVE' : 'INACTIVE'}
                </Text>
              </View>
            </View>

            <Switch
              value={isActive}
              onValueChange={setIsActive}
              trackColor={{
                false: '#CBD3DF',
                true: '#A9C2FF',
              }}
              thumbColor={
                isActive
                  ? COLORS.primary
                  : '#FFFFFF'
              }
            />
          </View>
        </View>

        {/* NEXT STEP INFORMATION */}

        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>
            What happens next?
          </Text>

          <Text style={styles.infoDescription}>
            After creating the template, you can configure its
            workflow stages, approval requirements, departments
            and estimated completion days.
          </Text>

          <View style={styles.infoStep}>
            <Text style={styles.infoStepNumber}>01</Text>
            <Text style={styles.infoStepText}>
              Create workflow template
            </Text>
          </View>

          <View style={styles.infoStep}>
            <Text style={styles.infoStepNumber}>02</Text>
            <Text style={styles.infoStepText}>
              Configure workflow stages
            </Text>
          </View>

          <View style={styles.infoStep}>
            <Text style={styles.infoStepNumber}>03</Text>
            <Text style={styles.infoStepText}>
              Define approval requirements
            </Text>
          </View>
        </View>

        {/* ACTION BUTTONS */}

        <View style={styles.buttonContainer}>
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
            onPress={handleCreateTemplate}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator
                color={COLORS.white}
                size="small"
              />
            ) : (
              <Text style={styles.submitButtonText}>
                Create Template
              </Text>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.bottomSpacing} />
      </ScrollView>
    </KeyboardAvoidingView>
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
    maxWidth: 900,
    width: '100%',
    alignSelf: 'center',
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
    marginBottom: 24,
  },

  headerIcon: {
    width: 49,
    height: 49,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },

  headerIconText: {
    color: COLORS.primary,
    fontSize: 22,
    fontWeight: '800',
  },

  pageTitle: {
    color: COLORS.navy,
    fontSize: 22,
    fontWeight: '800',
  },

  pageSubtitle: {
    color: COLORS.secondary,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 7,
  },

  formCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 17,
  },

  sectionHeader: {
    marginBottom: 23,
  },

  sectionTitle: {
    color: COLORS.navy,
    fontSize: 16,
    fontWeight: '800',
  },

  sectionDescription: {
    color: COLORS.secondary,
    fontSize: 11,
    lineHeight: 18,
    marginTop: 6,
  },

  label: {
    color: COLORS.navy,
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 9,
    marginTop: 17,
  },

  required: {
    color: COLORS.red,
  },

  input: {
    width: '100%',
    minHeight: 47,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 13,
    color: COLORS.navy,
    fontSize: 12,
    backgroundColor: COLORS.white,
  },

  inputError: {
    borderColor: COLORS.red,
  },

  textArea: {
    minHeight: 115,
    paddingTop: 13,
  },

  helperText: {
    color: COLORS.secondary,
    fontSize: 9,
    marginTop: 6,
  },

  errorText: {
    color: COLORS.red,
    fontSize: 10,
    marginTop: 6,
  },

  characterCount: {
    color: COLORS.secondary,
    fontSize: 9,
    textAlign: 'right',
    marginTop: 6,
  },

  statusCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F7F9FD',
    borderRadius: 12,
    padding: 15,
    marginTop: 24,
    gap: 12,
  },

  statusContent: {
    flex: 1,
  },

  statusTitle: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: '800',
  },

  statusDescription: {
    color: COLORS.secondary,
    fontSize: 10,
    lineHeight: 16,
    marginTop: 5,
  },

  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 7,
    marginTop: 9,
  },

  statusBadgeText: {
    fontSize: 9,
    fontWeight: '800',
  },

  infoCard: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: 15,
    padding: 18,
    marginBottom: 20,
  },

  infoTitle: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: '800',
  },

  infoDescription: {
    color: COLORS.secondary,
    fontSize: 11,
    lineHeight: 18,
    marginTop: 8,
    marginBottom: 16,
  },

  infoStep: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    gap: 12,
  },

  infoStepNumber: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '800',
  },

  infoStepText: {
    color: COLORS.navy,
    fontSize: 11,
    fontWeight: '600',
  },

  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 3,
  },

  cancelButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
  },

  cancelButtonText: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '700',
  },

  submitButton: {
    flex: 1.5,
    minHeight: 48,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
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
});