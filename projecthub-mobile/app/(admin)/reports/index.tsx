import React, {
  useCallback,
  useEffect,
  useState,
} from 'react';

import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';

import {
  getDashboardSummary,
  getProjectPerformance,
  getTeamPerformance,
  getEmployeePerformance,
  getSubmissionAnalytics,
} from '../../../services/reportService';

import type {
  DashboardSummary,
  ProjectPerformance,
  TeamPerformance,
  EmployeePerformance,
  SubmissionAnalytics,
} from '../../../types/report';

import { useToast } from '../../../components/ToastProvider';
import {
  downloadReport,
  getReportExportHistory,
} from '../../../services/reportExportService';
import type {
  ReportExportFormat,
  ReportExportHistoryItem,
  ReportExportType,
} from '../../../types/reportExport';

// ======================================================
// MAIN SCREEN
// ======================================================

export default function ReportsDashboardScreen() {
  const { showToast } = useToast();

  const [summary, setSummary] =
    useState<DashboardSummary | null>(null);

  const [projects, setProjects] =
    useState<ProjectPerformance[]>([]);

  const [teams, setTeams] =
    useState<TeamPerformance[]>([]);

  const [employees, setEmployees] =
    useState<EmployeePerformance[]>([]);

  const [submissions, setSubmissions] =
    useState<SubmissionAnalytics[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [exportType, setExportType] = useState<ReportExportType>('PROJECT');
  const [exportFormat, setExportFormat] = useState<ReportExportFormat>('PDF');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [exporting, setExporting] = useState(false);
  const [exportHistory, setExportHistory] = useState<ReportExportHistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const loadExportHistory = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const response = await getReportExportHistory();
      setExportHistory(Array.isArray(response) ? response : response.results || []);
    } catch (error) {
      console.error('Report export history error:', error);
      showToast('Unable to load export history.', 'error');
    } finally {
      setHistoryLoading(false);
    }
  }, [showToast]);

  const handleExport = async () => {
    const validDate = (value: string) =>
      !value || /^\\d{4}-\\d{2}-\\d{2}$/.test(value);

    if (!validDate(startDate) || !validDate(endDate)) {
      showToast('Enter dates in YYYY-MM-DD format.', 'error');
      return;
    }

    if (startDate && endDate && endDate < startDate) {
      showToast('End date cannot be earlier than start date.', 'error');
      return;
    }

    setExporting(true);
    try {
      await downloadReport({
        report_type: exportType,
        export_format: exportFormat,
        ...(startDate ? { start_date: startDate } : {}),
        ...(endDate ? { end_date: endDate } : {}),
      });
      showToast(`${exportFormat} report generated successfully.`, 'success');
      await loadExportHistory();
    } catch (error: any) {
      showToast(error?.message || 'Unable to generate report.', 'error');
    } finally {
      setExporting(false);
    }
  };


  // ====================================================
  // LOAD REPORTS
  // ====================================================

  const loadReports = useCallback(async () => {
    try {
      const [
        summaryData,
        projectData,
        teamData,
        employeeData,
        submissionData,
      ] = await Promise.all([
        getDashboardSummary(),
        getProjectPerformance(),
        getTeamPerformance(),
        getEmployeePerformance(),
        getSubmissionAnalytics(),
      ]);

      setSummary(summaryData);
      setProjects(projectData);
      setTeams(teamData);
      setEmployees(employeeData);
      setSubmissions(submissionData);
    } catch (error) {
      console.error('Reports loading error:', error);

      showToast(
        'Unable to load reports. Please check the Reports APIs.',
        'error'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [showToast]);

  useFocusEffect(
    useCallback(() => {
      loadReports();
      loadExportHistory();
    }, [loadReports, loadExportHistory])
  );

  const handleRefresh = () => {
    setRefreshing(true);
    loadReports();
  };

  // ====================================================
  // KPI CARD
  // ====================================================

  const renderKpi = (
    title: string,
    value: number,
    icon: keyof typeof Ionicons.glyphMap,
    color: string,
    background: string,
    subtitle: string
  ) => (
    <View style={styles.kpiCard}>
      <View
        style={[
          styles.kpiIcon,
          { backgroundColor: background },
        ]}
      >
        <Ionicons
          name={icon}
          size={21}
          color={color}
        />
      </View>

      <Text style={styles.kpiValue}>
        {value.toLocaleString()}
      </Text>

      <Text style={styles.kpiTitle}>
        {title}
      </Text>

      <Text style={styles.kpiSubtitle}>
        {subtitle}
      </Text>
    </View>
  );

  // ====================================================
  // PROGRESS BAR
  // ====================================================

  const renderProgress = (
    progress: number,
    color = '#2563EB'
  ) => {
    const safeProgress = Math.max(
      0,
      Math.min(100, progress)
    );

    return (
      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            {
              width: `${safeProgress}%`,
              backgroundColor: color,
            },
          ]}
        />
      </View>
    );
  };

  // ====================================================
  // PROJECT PERFORMANCE
  // ====================================================

  const renderProject = (project: ProjectPerformance) => (
    <View
      key={project.project_id}
      style={styles.performanceCard}
    >
      <View style={styles.performanceHeader}>
        <View style={styles.performanceInfo}>
          <Text style={styles.performanceTitle}>
            {project.project_name}
          </Text>

          <Text style={styles.performanceSubtitle}>
            {project.project_code}
          </Text>
        </View>

        <Text style={styles.percentage}>
          {project.progress}%
        </Text>
      </View>

      {renderProgress(project.progress)}

      <View style={styles.performanceFooter}>
        <Text style={styles.smallText}>
          {project.completed_tasks} / {project.total_tasks} tasks completed
        </Text>

        <Text style={styles.smallText}>
          {project.status.replaceAll('_', ' ')}
        </Text>
      </View>
    </View>
  );

  // ====================================================
  // TEAM PERFORMANCE
  // ====================================================

  const renderTeam = (team: TeamPerformance) => {
    const percentage =
      team.total_tasks > 0
        ? Math.round(
            (team.completed_tasks / team.total_tasks) * 100
          )
        : 0;

    return (
      <View
        key={team.team_id}
        style={styles.performanceCard}
      >
        <View style={styles.performanceHeader}>
          <View style={styles.performanceInfo}>
            <Text style={styles.performanceTitle}>
              {team.team_name}
            </Text>

            <Text style={styles.performanceSubtitle}>
              {team.department_name}
            </Text>
          </View>

          <Text style={styles.percentage}>
            {percentage}%
          </Text>
        </View>

        {renderProgress(percentage, '#7C3AED')}

        <View style={styles.performanceFooter}>
          <Text style={styles.smallText}>
            {team.total_members} members
          </Text>

          <Text style={styles.smallText}>
            {team.completed_tasks}/{team.total_tasks} completed
          </Text>
        </View>
      </View>
    );
  };

  // ====================================================
  // EMPLOYEE PERFORMANCE
  // ====================================================

  const renderEmployee = (employee: EmployeePerformance) => {
    const percentage =
      employee.total_tasks > 0
        ? Math.round(
            (employee.completed_tasks / employee.total_tasks) * 100
          )
        : 0;

    return (
      <View
        key={employee.employee_id}
        style={styles.employeeCard}
      >
        <View style={styles.employeeAvatar}>
          <Text style={styles.avatarText}>
            {employee.employee_name.charAt(0).toUpperCase()}
          </Text>
        </View>

        <View style={styles.employeeInfo}>
          <Text style={styles.performanceTitle}>
            {employee.employee_name}
          </Text>

          <Text style={styles.performanceSubtitle}>
            {employee.employee_code}
          </Text>

          {renderProgress(percentage, '#0891B2')}

          <Text style={styles.smallText}>
            {employee.completed_tasks} completed · {employee.pending_tasks} pending
          </Text>
        </View>

        <Text style={styles.percentage}>
          {percentage}%
        </Text>
      </View>
    );
  };

  // ====================================================
  // SUBMISSION ANALYTICS
  // ====================================================

  const submissionColors: Record<string, string> = {
    DRAFT: '#64748B',
    SUBMITTED: '#2563EB',
    UNDER_REVIEW: '#D97706',
    APPROVED: '#16A34A',
    REJECTED: '#DC2626',
    REVISION_REQUIRED: '#7C3AED',
  };

  // ====================================================
  // LOADING SCREEN
  // ====================================================

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator
          size="large"
          color="#2563EB"
        />

        <Text style={styles.loadingText}>
          Preparing analytics...
        </Text>
      </View>
    );
  }

  // ====================================================
  // ERROR STATE
  // ====================================================

  if (!summary) {
    return (
      <View style={styles.loadingContainer}>
        <Ionicons
          name="analytics-outline"
          size={42}
          color="#64748B"
        />

        <Text style={styles.emptyTitle}>
          Reports unavailable
        </Text>

        <TouchableOpacity
          style={styles.retryButton}
          onPress={() => {
            setLoading(true);
            loadReports();
          }}
        >
          <Text style={styles.retryText}>
            Retry
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ====================================================
  // MAIN RENDER
  // ====================================================

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor="#2563EB"
        />
      }
    >
      {/* HEADER */}

      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>
            PROJECTHUB / ADMIN
          </Text>

          <Text style={styles.pageTitle}>
            Reports & Analytics
          </Text>

          <Text style={styles.pageSubtitle}>
            Business performance at a glance.
          </Text>
        </View>

        <View style={styles.headerIcon}>
          <Ionicons
            name="analytics-outline"
            size={26}
            color="#2563EB"
          />
        </View>
      </View>


      {/* REPORT EXPORT CENTER */}
      <View style={styles.exportCard}>
        <View style={styles.exportHeading}>
          <View style={styles.exportHeadingIcon}>
            <Ionicons name="download-outline" size={21} color="#2563EB" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.exportTitle}>Export Reports</Text>
            <Text style={styles.exportSubtitle}>
              Generate downloadable project and team reports.
            </Text>
          </View>
        </View>

        <Text style={styles.exportFieldLabel}>Report type</Text>
        <View style={styles.choiceWrap}>
          {([
            ['PROJECT', 'Projects'],
            ['TEAM', 'Teams'],
            ['EMPLOYEE', 'Employees'],
            ['TASK', 'Tasks'],
            ['SUBMISSION', 'Submissions'],
            ['WORKFLOW', 'Workflows'],
          ] as [ReportExportType, string][]).map(([value, label]) => (
            <TouchableOpacity
              key={value}
              activeOpacity={0.8}
              onPress={() => setExportType(value)}
              style={[styles.choiceChip, exportType === value && styles.choiceChipActive]}
            >
              <Text style={[
                styles.choiceChipText,
                exportType === value && styles.choiceChipTextActive,
              ]}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.exportFieldLabel}>File format</Text>
        <View style={styles.formatRow}>
          {([
            ['PDF', 'document-text-outline'],
            ['EXCEL', 'grid-outline'],
            ['CSV', 'list-outline'],
          ] as [ReportExportFormat, keyof typeof Ionicons.glyphMap][]).map(([value, icon]) => (
            <TouchableOpacity
              key={value}
              activeOpacity={0.8}
              onPress={() => setExportFormat(value)}
              style={[styles.formatButton, exportFormat === value && styles.formatButtonActive]}
            >
              <Ionicons
                name={icon}
                size={17}
                color={exportFormat === value ? '#FFFFFF' : '#475569'}
              />
              <Text style={[
                styles.formatButtonText,
                exportFormat === value && styles.formatButtonTextActive,
              ]}>{value}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.exportFieldLabel}>Date range (optional)</Text>
        <View style={styles.dateRow}>
          <View style={styles.dateField}>
            <Text style={styles.dateCaption}>From</Text>
            <TextInput
              value={startDate}
              onChangeText={setStartDate}
              placeholder="YYYY-MM-DD"
              placeholderTextColor="#94A3B8"
              autoCapitalize="none"
              style={styles.dateInput}
            />
          </View>
          <View style={styles.dateField}>
            <Text style={styles.dateCaption}>To</Text>
            <TextInput
              value={endDate}
              onChangeText={setEndDate}
              placeholder="YYYY-MM-DD"
              placeholderTextColor="#94A3B8"
              autoCapitalize="none"
              style={styles.dateInput}
            />
          </View>
        </View>

        <TouchableOpacity
          activeOpacity={0.85}
          disabled={exporting}
          onPress={handleExport}
          style={[styles.exportButton, exporting && styles.exportButtonDisabled]}
        >
          {exporting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Ionicons name="cloud-download-outline" size={19} color="#FFFFFF" />
          )}
          <Text style={styles.exportButtonText}>
            {exporting ? 'Generating report...' : 'Generate & Download'}
          </Text>
        </TouchableOpacity>
        <Text style={styles.exportHint}>
          Date filters use the record creation date on the current backend.
        </Text>
      </View>

      {/* EXPORT HISTORY */}
      <View style={styles.historyHeader}>
        <View>
          <Text style={styles.sectionTitle}>Export History</Text>
          <Text style={styles.historySubtitle}>Recently generated reports</Text>
        </View>
        <TouchableOpacity onPress={loadExportHistory} disabled={historyLoading} style={styles.historyRefresh}>
          {historyLoading ? (
            <ActivityIndicator size="small" color="#2563EB" />
          ) : (
            <Ionicons name="refresh-outline" size={19} color="#2563EB" />
          )}
        </TouchableOpacity>
      </View>

      {exportHistory.length > 0 ? (
        exportHistory.slice(0, 8).map((item) => (
          <View key={item.id} style={styles.historyCard}>
            <View style={styles.historyIcon}>
              <Ionicons
                name={item.export_format === 'PDF'
                  ? 'document-text-outline'
                  : item.export_format === 'EXCEL' ? 'grid-outline' : 'list-outline'}
                size={19}
                color="#2563EB"
              />
            </View>
            <View style={styles.historyInfo}>
              <Text style={styles.historyTitle}>
                {item.report_type.replace(/_/g, ' ')} · {item.export_format}
              </Text>
              <Text style={styles.historyMeta}>
                {new Date(item.generated_at).toLocaleString()}
              </Text>
            </View>
            <View style={[
              styles.historyStatus,
              item.status === 'COMPLETED'
                ? styles.historyStatusSuccess
                : item.status === 'FAILED'
                  ? styles.historyStatusFailed
                  : styles.historyStatusPending,
            ]}>
              <Text style={styles.historyStatusText}>{item.status}</Text>
            </View>
          </View>
        ))
      ) : (
        <Text style={styles.emptyText}>
          {historyLoading ? 'Loading export history...' : 'No reports exported yet.'}
        </Text>
      )}

      {/* ORGANIZATION OVERVIEW */}

      <Text style={styles.sectionTitle}>
        Organization Overview
      </Text>

      <View style={styles.kpiGrid}>
        {renderKpi(
          'Employees',
          summary.total_employees,
          'people-outline',
          '#2563EB',
          '#DBEAFE',
          `${summary.active_employees} active`
        )}

        {renderKpi(
          'Projects',
          summary.total_projects,
          'briefcase-outline',
          '#7C3AED',
          '#EDE9FE',
          `${summary.active_projects} active`
        )}

        {renderKpi(
          'Tasks',
          summary.total_tasks,
          'checkbox-outline',
          '#0891B2',
          '#CFFAFE',
          `${summary.completed_tasks} completed`
        )}

        {renderKpi(
          'Teams',
          summary.total_teams,
          'people-circle-outline',
          '#D97706',
          '#FEF3C7',
          `${summary.active_teams} active`
        )}
      </View>

      {/* PROJECT STATUS */}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          Project Performance
        </Text>
      </View>

      <View style={styles.statusGrid}>
        <View style={styles.statusCard}>
          <Text style={styles.statusNumber}>
            {summary.active_projects}
          </Text>

          <Text style={styles.statusLabel}>
            Active
          </Text>
        </View>

        <View style={styles.statusCard}>
          <Text style={styles.statusNumber}>
            {summary.completed_projects}
          </Text>

          <Text style={styles.statusLabel}>
            Completed
          </Text>
        </View>

        <View style={styles.statusCard}>
          <Text style={[styles.statusNumber, { color: '#DC2626' }]}>
            {summary.delayed_projects}
          </Text>

          <Text style={styles.statusLabel}>
            Delayed
          </Text>
        </View>
      </View>

      {projects.length > 0 ? (
        projects.slice(0, 5).map(renderProject)
      ) : (
        <Text style={styles.emptyText}>
          No project performance data available.
        </Text>
      )}

      {/* TASK ANALYTICS */}

      <Text style={styles.sectionTitle}>
        Task Analytics
      </Text>

      <View style={styles.taskGrid}>
        <View style={styles.taskCard}>
          <Text style={styles.taskValue}>
            {summary.todo_tasks}
          </Text>

          <Text style={styles.taskLabel}>
            To Do
          </Text>
        </View>

        <View style={styles.taskCard}>
          <Text style={styles.taskValue}>
            {summary.in_progress_tasks}
          </Text>

          <Text style={styles.taskLabel}>
            In Progress
          </Text>
        </View>

        <View style={styles.taskCard}>
          <Text style={[styles.taskValue, { color: '#16A34A' }]}>
            {summary.completed_tasks}
          </Text>

          <Text style={styles.taskLabel}>
            Completed
          </Text>
        </View>

        <View style={styles.taskCard}>
          <Text style={[styles.taskValue, { color: '#DC2626' }]}>
            {summary.overdue_tasks}
          </Text>

          <Text style={styles.taskLabel}>
            Overdue
          </Text>
        </View>
      </View>

      {/* TEAM PERFORMANCE */}

      <Text style={styles.sectionTitle}>
        Team Performance
      </Text>

      {teams.length > 0 ? (
        teams.slice(0, 5).map(renderTeam)
      ) : (
        <Text style={styles.emptyText}>
          No team performance data available.
        </Text>
      )}

      {/* EMPLOYEE PERFORMANCE */}

      <Text style={styles.sectionTitle}>
        Employee Productivity
      </Text>

      {employees.length > 0 ? (
        employees.slice(0, 5).map(renderEmployee)
      ) : (
        <Text style={styles.emptyText}>
          No employee performance data available.
        </Text>
      )}

      {/* SUBMISSION ANALYTICS */}

      <Text style={styles.sectionTitle}>
        Submission Analytics
      </Text>

      <View style={styles.analyticsCard}>
        <Text style={styles.analyticsTotal}>
          {summary.total_submissions}
        </Text>

        <Text style={styles.analyticsSubtitle}>
          Total Submissions
        </Text>

        {submissions.map((item) => {
          const percentage =
            summary.total_submissions > 0
              ? (item.count / summary.total_submissions) * 100
              : 0;

          const color =
            submissionColors[item.status] ?? '#64748B';

          return (
            <View
              key={item.status}
              style={styles.submissionRow}
            >
              <View style={styles.submissionLabelRow}>
                <View
                  style={[
                    styles.legendDot,
                    { backgroundColor: color },
                  ]}
                />

                <Text style={styles.submissionLabel}>
                  {item.status.replaceAll('_', ' ')}
                </Text>

                <Text style={styles.submissionCount}>
                  {item.count}
                </Text>
              </View>

              {renderProgress(percentage, color)}
            </View>
          );
        })}
      </View>

      {/* WORKFLOW ANALYTICS */}

      <Text style={styles.sectionTitle}>
        Workflow Analytics
      </Text>

      <View style={styles.workflowCard}>
        <View>
          <Text style={styles.workflowValue}>
            {summary.total_workflows}
          </Text>

          <Text style={styles.workflowLabel}>
            Total Workflows
          </Text>
        </View>

        <View>
          <Text style={[styles.workflowValue, { color: '#16A34A' }]}>
            {summary.completed_workflows}
          </Text>

          <Text style={styles.workflowLabel}>
            Completed
          </Text>
        </View>
      </View>

      {/* ADDITIONAL SUMMARY */}

      <View style={styles.footerCard}>
        <Text style={styles.footerTitle}>
          Organization Summary
        </Text>

        <Text style={styles.footerText}>
          Departments: {summary.total_departments}
        </Text>

        <Text style={styles.footerText}>
          Designations: {summary.total_designations}
        </Text>

        <Text style={styles.footerText}>
          Clients: {summary.total_clients} ({summary.active_clients} active)
        </Text>

        <Text style={styles.footerText}>
          Approved Submissions: {summary.approved_submissions}
        </Text>

        <Text style={styles.footerText}>
          Rejected Submissions: {summary.rejected_submissions}
        </Text>

        <Text style={styles.footerText}>
          Pending Submissions: {summary.pending_submissions}
        </Text>
      </View>

      <Text style={styles.lastUpdated}>
        Pull down to refresh analytics.
      </Text>

      <View style={{ height: 35 }} />
    </ScrollView>
  );
}

// ======================================================
// STYLES
// ======================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },

  content: {
    padding: 18,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 25,
  },

  eyebrow: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 1.4,
    marginBottom: 8,
  },

  pageTitle: {
    fontSize: 25,
    fontWeight: '800',
    color: '#172554',
  },

  pageSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 6,
  },

  headerIcon: {
    width: 51,
    height: 51,
    borderRadius: 16,
    backgroundColor: '#DBEAFE',
    justifyContent: 'center',
    alignItems: 'center',
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#172554',
    marginTop: 18,
    marginBottom: 14,
  },

  sectionHeader: {
    marginTop: 8,
  },

  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },

  kpiCard: {
    width: '48.5%',
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#E8EEF5',
    padding: 15,
    marginBottom: 12,
  },

  kpiIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },

  kpiValue: {
    fontSize: 26,
    fontWeight: '800',
    color: '#172554',
  },

  kpiTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginTop: 4,
  },

  kpiSubtitle: {
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 5,
  },

  statusGrid: {
    flexDirection: 'row',
    gap: 9,
    marginBottom: 12,
  },

  statusCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 13,
    borderWidth: 1,
    borderColor: '#E8EEF5',
  },

  statusNumber: {
    fontSize: 22,
    fontWeight: '800',
    color: '#2563EB',
  },

  statusLabel: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 5,
  },

  performanceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 15,
    borderWidth: 1,
    borderColor: '#E8EEF5',
    marginBottom: 11,
  },

  performanceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },

  performanceInfo: {
    flex: 1,
  },

  performanceTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#334155',
  },

  performanceSubtitle: {
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 4,
  },

  percentage: {
    fontSize: 14,
    fontWeight: '800',
    color: '#2563EB',
  },

  progressTrack: {
    height: 7,
    backgroundColor: '#E2E8F0',
    borderRadius: 10,
    overflow: 'hidden',
    marginTop: 7,
  },

  progressFill: {
    height: '100%',
    borderRadius: 10,
  },

  performanceFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 9,
  },

  smallText: {
    fontSize: 10,
    color: '#64748B',
  },

  taskGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },

  taskCard: {
    width: '48.5%',
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 15,
    borderWidth: 1,
    borderColor: '#E8EEF5',
    marginBottom: 11,
  },

  taskValue: {
    fontSize: 24,
    fontWeight: '800',
    color: '#2563EB',
  },

  taskLabel: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 5,
  },

  employeeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#E8EEF5',
    padding: 13,
    marginBottom: 10,
    gap: 10,
  },

  employeeAvatar: {
    width: 39,
    height: 39,
    borderRadius: 13,
    backgroundColor: '#CFFAFE',
    justifyContent: 'center',
    alignItems: 'center',
  },

  avatarText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0891B2',
  },

  employeeInfo: {
    flex: 1,
  },

  analyticsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    padding: 17,
    borderWidth: 1,
    borderColor: '#E8EEF5',
  },

  analyticsTotal: {
    fontSize: 30,
    fontWeight: '800',
    color: '#172554',
  },

  analyticsSubtitle: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 3,
    marginBottom: 17,
  },

  submissionRow: {
    marginBottom: 16,
  },

  submissionLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },

  submissionLabel: {
    flex: 1,
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },

  submissionCount: {
    fontSize: 12,
    fontWeight: '800',
    color: '#172554',
  },

  workflowCard: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E8EEF5',
  },

  workflowValue: {
    fontSize: 26,
    fontWeight: '800',
    color: '#2563EB',
  },

  workflowLabel: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 5,
  },

  footerCard: {
    backgroundColor: '#172554',
    borderRadius: 17,
    padding: 19,
    marginTop: 19,
  },

  footerTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 13,
  },

  footerText: {
    fontSize: 11,
    color: '#CBD5E1',
    marginBottom: 9,
  },

  lastUpdated: {
    textAlign: 'center',
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 19,
  },

  emptyText: {
    fontSize: 12,
    color: '#94A3B8',
    paddingVertical: 15,
  },

  loadingContainer: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },

  loadingText: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 12,
  },

  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#172554',
    marginTop: 13,
  },

  retryButton: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 25,
    paddingVertical: 11,
    borderRadius: 11,
    marginTop: 18,
  },

  retryText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },

  exportCard: {
    backgroundColor: '#FFFFFF', borderRadius: 18, borderWidth: 1,
    borderColor: '#DBEAFE', padding: 16, marginBottom: 18,
    shadowColor: '#1E40AF', shadowOpacity: 0.05, shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 }, elevation: 2,
  },
  exportHeading: { flexDirection: 'row', alignItems: 'center', marginBottom: 18, gap: 11 },
  exportHeadingIcon: { width: 42, height: 42, borderRadius: 13, backgroundColor: '#DBEAFE', alignItems: 'center', justifyContent: 'center' },
  exportTitle: { fontSize: 16, fontWeight: '800', color: '#172554' },
  exportSubtitle: { fontSize: 10, color: '#64748B', marginTop: 4 },
  exportFieldLabel: { fontSize: 11, fontWeight: '800', color: '#334155', marginBottom: 9, marginTop: 8 },
  choiceWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choiceChip: { borderWidth: 1, borderColor: '#DCE5F0', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, backgroundColor: '#FFFFFF' },
  choiceChipActive: { backgroundColor: '#EFF6FF', borderColor: '#2563EB' },
  choiceChipText: { color: '#475569', fontSize: 10, fontWeight: '700' },
  choiceChipTextActive: { color: '#1D4ED8' },
  formatRow: { flexDirection: 'row', gap: 9 },
  formatButton: { flex: 1, minHeight: 42, borderWidth: 1, borderColor: '#DCE5F0', borderRadius: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, backgroundColor: '#FFFFFF' },
  formatButtonActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  formatButtonText: { fontSize: 10, fontWeight: '800', color: '#475569' },
  formatButtonTextActive: { color: '#FFFFFF' },
  dateRow: { flexDirection: 'row', gap: 10 },
  dateField: { flex: 1 },
  dateCaption: { fontSize: 10, color: '#64748B', marginBottom: 5 },
  dateInput: { height: 43, borderWidth: 1, borderColor: '#DCE5F0', borderRadius: 10, paddingHorizontal: 10, color: '#172554', backgroundColor: '#FFFFFF', fontSize: 11 },
  exportButton: { minHeight: 47, backgroundColor: '#2563EB', borderRadius: 12, marginTop: 17, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
  exportButtonDisabled: { opacity: 0.65 },
  exportButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  exportHint: { fontSize: 9, color: '#94A3B8', marginTop: 9, lineHeight: 14 },
  historyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 3 },
  historySubtitle: { fontSize: 10, color: '#94A3B8', marginTop: -8, marginBottom: 12 },
  historyRefresh: { width: 35, height: 35, borderRadius: 11, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
  historyCard: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#FFFFFF', borderRadius: 13, borderWidth: 1, borderColor: '#E8EEF5', padding: 12, marginBottom: 9 },
  historyIcon: { width: 36, height: 36, borderRadius: 11, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
  historyInfo: { flex: 1 },
  historyTitle: { fontSize: 11, fontWeight: '800', color: '#334155' },
  historyMeta: { fontSize: 9, color: '#94A3B8', marginTop: 4 },
  historyStatus: { paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8 },
  historyStatusSuccess: { backgroundColor: '#DCFCE7' },
  historyStatusFailed: { backgroundColor: '#FEE2E2' },
  historyStatusPending: { backgroundColor: '#FEF3C7' },
  historyStatusText: { fontSize: 8, fontWeight: '800', color: '#334155' },

});