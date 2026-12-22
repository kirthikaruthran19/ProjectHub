import React, { useCallback, useMemo, useState } from 'react';
import {
  Text,
  View,
  Pressable,
  StyleSheet,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  Page,
  Surface,
  SectionTitle,
  StatCard,
  StatusBadge,
  ProgressBar,
  LoadingState,
  ErrorNotice,
  EmptyState,
  PL,
  formatDate,
} from '../../../components/project-lead/ProjectLeadUI';
import {
  projectLeadApi,
  getProjectLeadUser,
  normalizeList,
} from '../../../services/projectLeadService';

const ACTIVE_TASK_STATUSES = ['TODO', 'PENDING', 'IN_PROGRESS', 'IN REVIEW', 'IN_REVIEW'];
const CLOSED_TASK_STATUSES = ['COMPLETED', 'CANCELLED'];

const safeNumber = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const getInitials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('') || 'PL';

export default function ProjectLeadHome() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [projects, setProjects] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const load = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);

    try {
      const profile = await getProjectLeadUser();
      setUser(profile);
      const id = profile?.id;

      const results = await Promise.allSettled([
        id
          ? projectLeadApi.getProjects(id)
          : Promise.reject(new Error('Project Lead account details are missing. Please sign in again.')),
        projectLeadApi.getTasks(),
        projectLeadApi.getSubmissions('SUBMITTED'),
      ]);

      const nextErrors: string[] = [];

      if (results[0].status === 'fulfilled') {
        setProjects(normalizeList(results[0].value));
      } else {
        nextErrors.push(`Projects: ${results[0].reason?.message || 'Unable to load'}`);
      }

      if (results[1].status === 'fulfilled') {
        setTasks(normalizeList(results[1].value));
      } else {
        nextErrors.push(`Tasks: ${results[1].reason?.message || 'Unable to load'}`);
      }

      if (results[2].status === 'fulfilled') {
        setSubmissions(normalizeList(results[2].value));
      } else {
        nextErrors.push(`Submissions: ${results[2].reason?.message || 'Unable to load'}`);
      }

      setErrors(nextErrors);
    } catch (error: any) {
      setErrors([error?.message || 'Unable to load your project workspace.']);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const metrics = useMemo(() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const activeProjects = projects.filter((project) => project.status === 'ACTIVE').length;
    const completedTasks = tasks.filter((task) => task.status === 'COMPLETED').length;
    const openTasks = tasks.filter((task) => !CLOSED_TASK_STATUSES.includes(String(task.status || '').toUpperCase())).length;
    const overdueTasks = tasks.filter((task) => {
      if (!task.due_date || CLOSED_TASK_STATUSES.includes(String(task.status || '').toUpperCase())) return false;
      const due = new Date(task.due_date);
      return !Number.isNaN(due.getTime()) && due < today;
    }).length;
    const dueSoonTasks = tasks.filter((task) => {
      if (!task.due_date || CLOSED_TASK_STATUSES.includes(String(task.status || '').toUpperCase())) return false;
      const due = new Date(task.due_date);
      const days = (due.getTime() - today.getTime()) / 86400000;
      return !Number.isNaN(days) && days >= 0 && days <= 7;
    }).length;
    const averageProgress = projects.length
      ? Math.round(projects.reduce((sum, project) => sum + Math.min(100, Math.max(0, safeNumber(project.progress))), 0) / projects.length)
      : 0;

    return {
      activeProjects,
      completedTasks,
      openTasks,
      overdueTasks,
      dueSoonTasks,
      averageProgress,
      completionRate: tasks.length ? Math.round((completedTasks / tasks.length) * 100) : 0,
    };
  }, [projects, tasks]);

  const firstName =
    user?.first_name ||
    user?.full_name?.split(' ')[0] ||
    user?.username ||
    'Project Lead';

  const displayName = user?.full_name || [user?.first_name, user?.last_name].filter(Boolean).join(' ') || firstName;
  const pendingTasks = tasks
    .filter((task) => !CLOSED_TASK_STATUSES.includes(String(task.status || '').toUpperCase()))
    .sort((a, b) => {
      const aDate = a.due_date ? new Date(a.due_date).getTime() : Number.MAX_SAFE_INTEGER;
      const bDate = b.due_date ? new Date(b.due_date).getTime() : Number.MAX_SAFE_INTEGER;
      return aDate - bDate;
    });
  const priorityTasks = pendingTasks.slice(0, 4);
  const featuredProjects = [...projects]
    .sort((a, b) => safeNumber(b.progress) - safeNumber(a.progress))
    .slice(0, 4);

  const go = (path: string) => {
    const routeMap: Record<string, string> = {
  '/dashboard': '/(project-lead)/(tabs)/dashboard',
  '/projects': '/(project-lead)/(tabs)/projects',
  '/teams': '/(project-lead)/(tabs)/teams',
  '/tasks': '/(project-lead)/(tabs)/tasks',
  '/more': '/(project-lead)/(tabs)/more',
  '/create-task': '/(project-lead)/(tabs)/more/create-task',
  '/submissions': '/(project-lead)/(tabs)/more/submissions',
  '/workflows': '/(project-lead)/(tabs)/more/workflows',
  '/lead-reports': '/(project-lead)/(tabs)/more/lead-reports',
  '/notifications': '/(project-lead)/(tabs)/more/notifications',
  '/profile': '/(project-lead)/(tabs)/more/profile',
};
    const target = routeMap[path];
    if (!target) {
      console.warn('[Project Lead] Unknown dashboard destination:', path);
      return;
    }
    console.log('[Project Lead] Dashboard navigation:', target);
    router.push({ pathname: target as any });
  };
  const openProject = (id: string | number) =>
    router.push({ pathname: '/(project-lead)/(tabs)/project/[id]' as any, params: { id: String(id) } });
  const openTask = (id: string | number) =>
    router.push({ pathname: '/(project-lead)/(tabs)/task/[id]' as any, params: { id: String(id) } });

  if (loading) {
    return (
      <Page>
        <LoadingState label="Preparing your project workspaceâ€¦" />
      </Page>
    );
  }

  return (
    <Page>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => load(true)}
            tintColor={PL.blue}
            colors={[PL.blue]}
          />
        }
      >
        <View style={styles.topBar}>
          <View style={styles.brandBlock}>
            <View style={styles.brandIcon}>
              <Ionicons name="layers" size={19} color="#FFFFFF" />
            </View>
            <View>
              <Text style={styles.brandName}>PROJECTHUB</Text>
              <Text style={styles.brandCaption}>PROJECT LEAD WORKSPACE</Text>
            </View>
          </View>
          <View style={styles.topActions}>
            <Pressable
              accessibilityLabel="Refresh dashboard"
              onPress={() => load(true)}
              style={styles.iconButton}
            >
              <Ionicons name="refresh-outline" size={19} color={PL.navy} />
            </Pressable>
            <Pressable
              accessibilityLabel="Open notifications"
              onPress={() => go('/notifications')}
              style={styles.iconButton}
            >
              <Ionicons name="notifications-outline" size={20} color={PL.navy} />
              {submissions.length > 0 && <View style={styles.notificationDot} />}
            </Pressable>
            <Pressable
              accessibilityLabel="Open profile"
              onPress={() => go('/profile')}
              style={styles.avatar}
            >
              <Text style={styles.avatarText}>{getInitials(displayName)}</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.greetingRow}>
          <View style={styles.greetingCopy}>
            <Text style={styles.dateLabel}>
              {new Date().toLocaleDateString('en-IN', {
                weekday: 'long',
                day: '2-digit',
                month: 'long',
                year: 'numeric',
              })}
            </Text>
            <Text style={styles.greeting}>Good day, {firstName}</Text>
            <Text style={styles.greetingSub}>Hereâ€™s your delivery overview for today.</Text>
          </View>
        </View>

        <View style={styles.hero}>
          <View style={styles.heroOrbOne} />
          <View style={styles.heroOrbTwo} />
          <View style={styles.heroContent}>
            <View style={styles.heroPill}>
              <View style={styles.liveDot} />
              <Text style={styles.heroPillText}>YOUR PROJECT OVERVIEW</Text>
            </View>
            <Text style={styles.heroTitle}>Lead work forward.</Text>
            <Text style={styles.heroText}>
              Keep projects on track, unblock your team and deliver every milestone with confidence.
            </Text>
            <Pressable style={styles.heroButton} onPress={() => go('/projects')}>
              <Text style={styles.heroButtonText}>Explore projects</Text>
              <Ionicons name="arrow-forward" size={16} color={PL.blue} />
            </Pressable>
          </View>
          <View style={styles.heroIllustration}>
            <View style={styles.heroIllustrationInner}>
              <Ionicons name="analytics-outline" size={37} color="#FFFFFF" />
            </View>
            <View style={styles.heroCheck}>
              <Ionicons name="checkmark" size={15} color="#FFFFFF" />
            </View>
          </View>
        </View>

        {errors.length > 0 && (
          <View style={styles.errorWrap}>
            <ErrorNotice message={errors.join('\n')} />
          </View>
        )}

        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionEyebrow}>AT A GLANCE</Text>
            <Text style={styles.sectionTitle}>Workspace pulse</Text>
          </View>
          <Pressable onPress={() => load(true)} style={styles.textAction}>
            <Ionicons name="sync-outline" size={15} color={PL.blue} />
            <Text style={styles.textActionLabel}>Sync</Text>
          </Pressable>
        </View>

        <View style={styles.statGrid}>
          <StatCard label="Assigned projects" value={projects.length} icon="briefcase-outline" tone="blue" detail={`${metrics.activeProjects} active`} />
          <StatCard label="Open tasks" value={metrics.openTasks} icon="checkbox-outline" tone="purple" detail={`${metrics.completedTasks} completed`} />
          <StatCard label="Awaiting review" value={submissions.length} icon="document-text-outline" tone="amber" detail="Submitted work" />
          <StatCard label="Overdue tasks" value={metrics.overdueTasks} icon="alert-circle-outline" tone="green" detail="Needs attention" />
        </View>

        <Surface>
          <View style={styles.performanceHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardEyebrow}>DELIVERY HEALTH</Text>
              <Text style={styles.cardTitle}>Portfolio performance</Text>
              <Text style={styles.cardSub}>Average progress across assigned projects</Text>
            </View>
            <View style={styles.progressRing}>
              <Text style={styles.progressRingValue}>{metrics.averageProgress}%</Text>
            </View>
          </View>
          <ProgressBar value={metrics.averageProgress} />
          <View style={styles.performanceFooter}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#2F69E8' }]} />
              <Text style={styles.legendText}>{metrics.activeProjects} active projects</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#18A77D' }]} />
              <Text style={styles.legendText}>{metrics.completionRate}% task completion</Text>
            </View>
          </View>
        </Surface>

        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionEyebrow}>YOUR PORTFOLIO</Text>
            <Text style={styles.sectionTitle}>Assigned projects</Text>
          </View>
          <Pressable onPress={() => go('/projects')} style={styles.textAction}>
            <Text style={styles.textActionLabel}>View all</Text>
            <Ionicons name="arrow-forward" size={15} color={PL.blue} />
          </Pressable>
        </View>

        <Surface>
          {featuredProjects.length === 0 ? (
            <EmptyState
              title="No assigned projects yet"
              message="Projects assigned to your Project Lead account will appear here."
              icon="briefcase-outline"
            />
          ) : (
            featuredProjects.map((project, index) => (
              <Pressable
                key={project.id}
                onPress={() => openProject(project.id)}
                style={[styles.projectRow, index === featuredProjects.length - 1 && styles.lastRow]}
              >
                <View style={styles.projectMark}>
                  <Ionicons name="cube-outline" size={20} color={PL.blue} />
                </View>
                <View style={styles.projectBody}>
                  <View style={styles.projectTitleRow}>
                    <Text style={styles.projectName} numberOfLines={1}>{project.project_name || project.name || 'Untitled project'}</Text>
                    <StatusBadge value={project.status} />
                  </View>
                  <Text style={styles.projectMeta}>
                    {project.project_code || `Project #${project.id}`}  Â·  Due {formatDate(project.end_date)}
                  </Text>
                  <View style={styles.projectProgressRow}>
                    <View style={styles.projectProgress}>
                      <ProgressBar value={safeNumber(project.progress)} />
                    </View>
                    <Text style={styles.progressLabel}>{safeNumber(project.progress)}%</Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={17} color="#A5B1C4" />
              </Pressable>
            ))
          )}
        </Surface>

        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionEyebrow}>STAY AHEAD</Text>
            <Text style={styles.sectionTitle}>Upcoming task priorities</Text>
          </View>
          <Pressable onPress={() => go('/tasks')} style={styles.textAction}>
            <Text style={styles.textActionLabel}>All tasks</Text>
            <Ionicons name="arrow-forward" size={15} color={PL.blue} />
          </Pressable>
        </View>

        <Surface>
          <View style={styles.taskSummary}>
            <View style={styles.taskSummaryItem}>
              <Text style={styles.taskSummaryValue}>{metrics.dueSoonTasks}</Text>
              <Text style={styles.taskSummaryLabel}>Due in 7 days</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.taskSummaryItem}>
              <Text style={[styles.taskSummaryValue, metrics.overdueTasks > 0 && { color: '#D94B5B' }]}>{metrics.overdueTasks}</Text>
              <Text style={styles.taskSummaryLabel}>Overdue</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.taskSummaryItem}>
              <Text style={styles.taskSummaryValue}>{metrics.completedTasks}</Text>
              <Text style={styles.taskSummaryLabel}>Completed</Text>
            </View>
          </View>
          {priorityTasks.length === 0 ? (
            <EmptyState
              title="You're all caught up"
              message="Open tasks assigned to your projects will appear here."
              icon="checkmark-done-outline"
            />
          ) : (
            priorityTasks.map((task, index) => (
              <Pressable
                key={task.id}
                onPress={() => openTask(task.id)}
                style={[styles.taskRow, index === priorityTasks.length - 1 && styles.lastRow]}
              >
                <View style={styles.taskIcon}>
                  <Ionicons name="clipboard-outline" size={18} color={PL.blue} />
                </View>
                <View style={styles.taskBody}>
                  <Text style={styles.taskTitle} numberOfLines={1}>{task.title || task.task_name || 'Untitled task'}</Text>
                  <Text style={styles.taskMeta} numberOfLines={1}>
                    {task.project_name || task.task_code || 'Project task'}  Â·  Due {formatDate(task.due_date)}
                  </Text>
                </View>
                <StatusBadge value={task.status} />
              </Pressable>
            ))
          )}
        </Surface>

        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionEyebrow}>WORKFLOW</Text>
            <Text style={styles.sectionTitle}>Quick actions</Text>
          </View>
        </View>
        <View style={styles.actionGrid}>
          <ActionTile icon="add-circle-outline" title="Create a task" caption="Assign and track work" onPress={() => go('/create-task')} />
          <ActionTile icon="people-outline" title="Team directory" caption="View your team" onPress={() => go('/teams')} />
          <ActionTile icon="document-text-outline" title="Review submissions" caption={`${submissions.length} waiting for review`} onPress={() => go('/submissions')} />
          <ActionTile icon="git-network-outline" title="Workflows" caption="Manage work stages" onPress={() => go('/workflows')} />
          <ActionTile icon="bar-chart-outline" title="Reports & insights" caption="View delivery reports" onPress={() => go('/lead-reports')} />
          <ActionTile icon="notifications-outline" title="Notifications" caption="Stay up to date" onPress={() => go('/notifications')} />
        </View>

        <Pressable style={styles.profileStrip} onPress={() => go('/profile')}>
          <View style={styles.profileStripIcon}>
            <Ionicons name="person-circle-outline" size={23} color={PL.blue} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.profileStripTitle}>Your profile & preferences</Text>
            <Text style={styles.profileStripSub}>Manage your account details</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#93A1B7" />
        </Pressable>

        <Text style={styles.footer}>PROJECTHUB  Â·  PROJECT LEAD WORKSPACE</Text>
      </ScrollView>
    </Page>
  );
}

function ActionTile({
  icon,
  title,
  caption,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  caption: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.actionTile, pressed && styles.actionTilePressed]}>
      <View style={styles.actionIcon}>
        <Ionicons name={icon} size={21} color={PL.blue} />
      </View>
      <Text style={styles.actionTitle}>{title}</Text>
      <Text style={styles.actionCaption}>{caption}</Text>
      <View style={styles.actionArrow}>
        <Ionicons name="arrow-up-outline" size={14} color={PL.blue} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 30,
    gap: 16,
  },
  topBar: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandBlock: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandIcon: {
    width: 39, height: 39, borderRadius: 13,
    backgroundColor: PL.navy, alignItems: 'center', justifyContent: 'center',
  },
  brandName: { color: PL.navy, fontSize: 13, fontWeight: '900', letterSpacing: 1.1 },
  brandCaption: { color: PL.muted, fontSize: 8, fontWeight: '800', letterSpacing: 1.2, marginTop: 3 },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconButton: {
    width: 39, height: 39, borderRadius: 13, backgroundColor: '#FFFFFF',
    borderWidth: 1, borderColor: PL.border, alignItems: 'center', justifyContent: 'center',
  },
  notificationDot: {
    position: 'absolute', top: 8, right: 8, width: 7, height: 7,
    borderRadius: 5, backgroundColor: '#F06B75', borderWidth: 1, borderColor: '#FFFFFF',
  },
  avatar: {
    width: 39, height: 39, borderRadius: 14, backgroundColor: '#E7EEFF',
    borderWidth: 1, borderColor: '#D5E1FF', alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { color: PL.blue, fontSize: 12, fontWeight: '900' },
  greetingRow: { paddingTop: 2, paddingBottom: 1 },
  greetingCopy: { gap: 4 },
  dateLabel: { color: PL.muted, fontSize: 10, fontWeight: '700', letterSpacing: 0.3 },
  greeting: { color: PL.navy, fontSize: 25, lineHeight: 31, fontWeight: '900', letterSpacing: -0.7 },
  greetingSub: { color: PL.muted, fontSize: 12, lineHeight: 18 },
  hero: {
    minHeight: 194, backgroundColor: '#173A76', borderRadius: 23,
    padding: 19, flexDirection: 'row', overflow: 'hidden', alignItems: 'center',
  },
  heroOrbOne: {
    position: 'absolute', width: 210, height: 210, borderRadius: 110,
    backgroundColor: '#356AE6', opacity: 0.30, right: -68, top: -95,
  },
  heroOrbTwo: {
    position: 'absolute', width: 130, height: 130, borderRadius: 70,
    backgroundColor: '#79A0FF', opacity: 0.12, right: 40, bottom: -90,
  },
  heroContent: { flex: 1, zIndex: 1 },
  heroPill: {
    alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 9, paddingVertical: 6, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  liveDot: { width: 6, height: 6, borderRadius: 4, backgroundColor: '#65E0B4' },
  heroPillText: { color: '#D8E5FF', fontSize: 8, fontWeight: '900', letterSpacing: 1 },
  heroTitle: { color: '#FFFFFF', fontSize: 22, lineHeight: 27, fontWeight: '900', marginTop: 11, letterSpacing: -0.5 },
  heroText: { color: '#D5E2FF', fontSize: 10, lineHeight: 16, marginTop: 7, maxWidth: 235 },
  heroButton: {
    alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#FFFFFF', borderRadius: 11, paddingHorizontal: 12, paddingVertical: 9, marginTop: 13,
  },
  heroButtonText: { color: PL.blue, fontSize: 10, fontWeight: '900' },
  heroIllustration: {
    width: 62, height: 62, borderRadius: 21, backgroundColor: '#4778E7',
    alignItems: 'center', justifyContent: 'center', marginLeft: 7, transform: [{ rotate: '-7deg' }],
  },
  heroIllustrationInner: { alignItems: 'center', justifyContent: 'center' },
  heroCheck: {
    position: 'absolute', right: -5, bottom: -5, width: 25, height: 25,
    borderRadius: 9, backgroundColor: '#18A77D', alignItems: 'center',
    justifyContent: 'center', borderWidth: 2, borderColor: '#173A76',
  },
  errorWrap: { marginTop: -4 },
  sectionHeading: {
    flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between',
    marginTop: 3, marginBottom: -7,
  },
  sectionEyebrow: { color: PL.blue, fontSize: 8, fontWeight: '900', letterSpacing: 1.35 },
  sectionTitle: { color: PL.navy, fontSize: 17, lineHeight: 22, fontWeight: '900', marginTop: 3 },
  textAction: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 5 },
  textActionLabel: { color: PL.blue, fontSize: 10, fontWeight: '900' },
  statGrid: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'stretch',
    columnGap: 0,
    rowGap: 12,
  },
  performanceHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  cardEyebrow: { color: PL.blue, fontSize: 8, fontWeight: '900', letterSpacing: 1.2 },
  cardTitle: { color: PL.navy, fontSize: 14, fontWeight: '900', marginTop: 4 },
  cardSub: { color: PL.muted, fontSize: 10, marginTop: 4 },
  progressRing: {
    width: 57, height: 57, borderRadius: 19, backgroundColor: '#EAF1FF',
    borderWidth: 1, borderColor: '#DCE7FF', alignItems: 'center', justifyContent: 'center',
  },
  progressRingValue: { color: PL.blue, fontSize: 15, fontWeight: '900' },
  performanceFooter: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10, marginTop: 13 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 7, height: 7, borderRadius: 5 },
  legendText: { color: PL.muted, fontSize: 9, fontWeight: '700' },
  projectRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: '#EEF2F8' },
  lastRow: { borderBottomWidth: 0 },
  projectMark: { width: 40, height: 40, borderRadius: 13, backgroundColor: PL.pale, alignItems: 'center', justifyContent: 'center' },
  projectBody: { flex: 1, minWidth: 0 },
  projectTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 7 },
  projectName: { flex: 1, minWidth: 0, color: PL.navy, fontSize: 11, fontWeight: '900' },
  projectMeta: { color: PL.muted, fontSize: 9, marginTop: 5 },
  projectProgressRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  projectProgress: { flex: 1 },
  progressLabel: { color: PL.blue, fontSize: 9, fontWeight: '900', width: 29, textAlign: 'right' },
  taskSummary: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around',
    backgroundColor: '#F7F9FE', borderRadius: 14, paddingVertical: 12, marginBottom: 7,
  },
  taskSummaryItem: { flex: 1, alignItems: 'center', gap: 3 },
  taskSummaryValue: { color: PL.navy, fontSize: 17, fontWeight: '900' },
  taskSummaryLabel: { color: PL.muted, fontSize: 8, fontWeight: '700' },
  summaryDivider: { width: 1, height: 27, backgroundColor: '#E4EAF4' },
  taskRow: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#EEF2F8' },
  taskIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: PL.pale, alignItems: 'center', justifyContent: 'center' },
  taskBody: { flex: 1, minWidth: 0 },
  taskTitle: { color: PL.navy, fontSize: 11, fontWeight: '900' },
  taskMeta: { color: PL.muted, fontSize: 9, marginTop: 4 },
  actionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  actionTile: {
    width: '48%', minHeight: 122, flexGrow: 1, flexBasis: '45%',
    backgroundColor: '#FFFFFF', borderRadius: 17, borderWidth: 1,
    borderColor: PL.border, padding: 13, shadowColor: '#536B98',
    shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05,
    shadowRadius: 10, elevation: 2,
  },
  actionTilePressed: { opacity: 0.78, transform: [{ scale: 0.985 }] },
  actionIcon: {
    width: 37, height: 37, borderRadius: 12, backgroundColor: '#EAF1FF',
    alignItems: 'center', justifyContent: 'center', marginBottom: 9,
  },
  actionTitle: { color: PL.navy, fontSize: 11, fontWeight: '900' },
  actionCaption: { color: PL.muted, fontSize: 9, lineHeight: 14, marginTop: 4, paddingRight: 12 },
  actionArrow: { position: 'absolute', top: 14, right: 13 },
  profileStrip: {
    flexDirection: 'row', alignItems: 'center', gap: 11,
    backgroundColor: '#F1F5FF', borderRadius: 15, borderWidth: 1,
    borderColor: '#E3EBFF', padding: 12,
  },
  profileStripIcon: { width: 39, height: 39, borderRadius: 13, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  profileStripTitle: { color: PL.navy, fontSize: 11, fontWeight: '900' },
  profileStripSub: { color: PL.muted, fontSize: 9, marginTop: 3 },
  footer: { color: '#A0ABC0', textAlign: 'center', fontSize: 8, fontWeight: '800', letterSpacing: 1.1, paddingTop: 3 },
});



