import React, { useCallback, useState } from 'react';
import {
  Alert,
  Platform,
  Text,
  View,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from 'expo-router';

import {
  PMPage,
  PMHeader,
  PMCard,
  PMRow,
  PMBadge,
  PMLoading,
  PMError,
  PMEmpty,
  PMButton,
  PMSection,
} from '../../../components/project-manager/ProjectManagerUI';

import {
  pmApi,
  listOf,
} from '../../../services/projectManagerService';

interface Project {
  id: number;
  project_name: string;
  project_code?: string;
  project_lead?: number | null;
  project_lead_name?: string;
  status: string;
}

interface ProjectLead {
  id: number;
  username?: string;
  full_name?: string;
  email?: string;
  role?: string;
}

function notify(title: string, message: string) {
  if (Platform.OS === 'web') {
    window.alert(`${title}\n\n${message}`);
  } else {
    Alert.alert(title, message);
  }
}

export default function ProjectAllocation() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [leads, setLeads] = useState<ProjectLead[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [projectResponse, leadResponse] = await Promise.all([
        pmApi.getProjects(),
        pmApi.getLeads(),
      ]);

      setProjects(listOf(projectResponse) as Project[]);
      setLeads(listOf(leadResponse) as ProjectLead[]);
    } catch (err: any) {
      setError(
        err?.message || 'Unable to load project allocation data.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const assign = async (projectId: number, leadId: number) => {
    if (busy) return;

    setBusy(true);

    try {
      await pmApi.assignLead(projectId, leadId);

      notify(
        'Project Lead Assigned',
        'The Project Lead has been successfully assigned.'
      );

      setSelected(null);
      await load();
    } catch (err: any) {
      notify(
        'Assignment Failed',
        err?.message || 'Unable to assign the Project Lead.'
      );
    } finally {
      setBusy(false);
    }
  };

  const remove = async (projectId: number) => {
    if (busy) return;

    setBusy(true);

    try {
      await pmApi.removeLead(projectId);

      notify(
        'Assignment Removed',
        'The Project Lead assignment has been removed.'
      );

      await load();
    } catch (err: any) {
      notify(
        'Unable to Remove Assignment',
        err?.message || 'Please try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <PMPage>
        <PMHeader title="Project Allocation" />
        <PMLoading />
      </PMPage>
    );
  }

  return (
    <PMPage>
      <PMHeader
        title="Project Allocation"
        subtitle="Assign and manage Project Leads for your projects."
      />

      {!!error && (
        <PMError message={error} retry={load} />
      )}

      <PMCard>
        <Text
          style={{
            fontSize: 13,
            color: '#71819B',
            lineHeight: 21,
          }}
        >
          Select a project and assign an available Project Lead.
          You can also change or remove an existing assignment.
        </Text>
      </PMCard>

      <PMSection title="Projects and Current Allocation" />

      {projects.map((project) => {
        const isSelected = selected === project.id;

        return (
          <PMCard key={project.id}>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: '900',
                    color: '#10264A',
                  }}
                >
                  {project.project_name}
                </Text>

                <Text
                  style={{
                    fontSize: 11,
                    color: '#71819B',
                    marginTop: 5,
                  }}
                >
                  {project.project_code || `Project #${project.id}`}
                </Text>
              </View>

              <PMBadge value={project.status} />
            </View>

            <Text
              style={{
                fontSize: 12,
                color: '#71819B',
                marginTop: 14,
              }}
            >
              Current Project Lead:{' '}
              <Text
                style={{
                  color: '#172B4D',
                  fontWeight: '800',
                }}
              >
                {project.project_lead_name || 'Not assigned'}
              </Text>
            </Text>

            {isSelected ? (
              <View style={{ marginTop: 12 }}>
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: '800',
                    color: '#10264A',
                    marginBottom: 10,
                  }}
                >
                  Select a Project Lead
                </Text>

                {leads.map((lead) => (
                  <PMRow
                    key={lead.id}
                    title={
                      lead.full_name ||
                      lead.username ||
                      `Lead #${lead.id}`
                    }
                    subtitle={
                      lead.email || lead.role || 'Project Lead'
                    }
                    icon="person-outline"
                    onPress={() =>
                      assign(project.id, Number(lead.id))
                    }
                  />
                ))}

                {!leads.length && (
                  <PMEmpty
                    message="No active Project Leads were returned by the API."
                  />
                )}

                <PMButton
                  title="Cancel Selection"
                  secondary
                  onPress={() => setSelected(null)}
                />
              </View>
            ) : (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  marginTop: 12,
                }}
              >
                <View style={{ flex: 1 }}>
                  <PMButton
                    title={
                      project.project_lead
                        ? 'Change Project Lead'
                        : 'Assign Project Lead'
                    }
                    icon="person-add-outline"
                    onPress={() => setSelected(project.id)}
                    disabled={busy}
                  />
                </View>

                {!!project.project_lead && (
                  <PMButton
                    title="Remove"
                    secondary
                    onPress={() => remove(project.id)}
                    disabled={busy}
                  />
                )}
              </View>
            )}
          </PMCard>
        );
      })}

      {!projects.length && !error && (
        <PMEmpty
          message="No projects are assigned to your account."
        />
      )}

      {busy && (
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 8,
            paddingVertical: 12,
          }}
        >
          <ActivityIndicator color="#2563EB" />

          <Text
            style={{
              color: '#71819B',
              fontSize: 12,
              fontWeight: '600',
            }}
          >
            Updating project allocation...
          </Text>
        </View>
      )}
    </PMPage>
  );
}