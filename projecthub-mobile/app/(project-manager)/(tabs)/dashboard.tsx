import React,{useCallback,useState} from 'react';
import { View,Text,RefreshControl,ScrollView } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { PMPage,PMHeader,PMCard,PMStat,PMSection,PMRow,PMBadge,PMLoading,PMError,PMEmpty,dateLabel } from '../../../components/project-manager/ProjectManagerUI';
import { pmApi,listOf,getProjectManagerUser } from '../../../services/projectManagerService';

export default function ProjectManagerDashboard(){
 const router=useRouter(); const [projects,setProjects]=useState<any[]>([]); const [tasks,setTasks]=useState<any[]>([]); const [user,setUser]=useState<any>(null); const [loading,setLoading]=useState(true); const [refreshing,setRefreshing]=useState(false); const [error,setError]=useState('');
 const load=useCallback(async(refresh=false)=>{refresh?setRefreshing(true):setLoading(true);setError('');try{
  const [p,t,u]=await Promise.all([pmApi.getProjects(),pmApi.getTasks(),getProjectManagerUser()]);
  setProjects(listOf(p));setTasks(listOf(t));setUser(u);
 }catch(e:any){setError(e.message||'Unable to load manager dashboard.');}finally{setLoading(false);setRefreshing(false);}},[]);
 useFocusEffect(useCallback(()=>{load();},[load]));
 const today=new Date();today.setHours(0,0,0,0);
 const overdue=projects.filter(p=>p.end_date&&new Date(p.end_date)<today&&!['COMPLETED','CANCELLED'].includes(p.status)).length;
 const active=projects.filter(p=>p.status==='ACTIVE').length,completed=projects.filter(p=>p.status==='COMPLETED').length;
 const name=user?.first_name||user?.full_name?.split(' ')[0]||user?.username||'Manager';
 if(loading)return <PMPage><PMLoading/></PMPage>;
 return <PMPage>
  <PMHeader title={`Good day, ${name}`} subtitle="Your project portfolio at a glance."/>
  {!!error&&<PMError message={error} retry={()=>load()}/>}
  <PMCard><Text style={{color:'#356AE6',fontSize:10,fontWeight:'900',letterSpacing:1}}>PROJECT MANAGER WORKSPACE</Text><Text style={{fontSize:22,fontWeight:'900',color:'#10264A',marginTop:8}}>Plan clearly. Deliver confidently.</Text><Text style={{fontSize:12,lineHeight:19,color:'#71819B',marginTop:7}}>Monitor delivery, assign Project Leads and keep budgets and timelines visible.</Text></PMCard>
  <PMSection title="Portfolio overview" action="Refresh" onAction={()=>load(true)}/>
  <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',gap:10}}>
   <PMStat title="Total projects" value={projects.length} icon="briefcase-outline"/>
   <PMStat title="Active projects" value={active} icon="pulse-outline" tone="green"/>
   <PMStat title="Completed" value={completed} icon="checkmark-circle-outline" tone="purple"/>
   <PMStat title="Overdue" value={overdue} icon="alert-circle-outline" tone="amber"/>
  </View>
  <PMSection title="Project attention"/>
  <PMCard>{projects.filter(p=>p.end_date&&new Date(p.end_date)<today&&!['COMPLETED','CANCELLED'].includes(p.status)).length===0?<PMEmpty message="No overdue projects. Your portfolio is on schedule."/>:
   projects.filter(p=>p.end_date&&new Date(p.end_date)<today&&!['COMPLETED','CANCELLED'].includes(p.status)).slice(0,5).map(p=><PMRow key={p.id} title={p.project_name} subtitle={`Due ${dateLabel(p.end_date)} · ${p.project_code}`} icon="warning-outline" right={<PMBadge value="OVERDUE"/>}/>)}</PMCard>
  <PMSection title="Recent projects" action="View all" onAction={()=>router.push('/(project-manager)/(tabs)/projects' as any)}/>
  <PMCard>{projects.slice(0,5).map(p=><PMRow key={p.id} title={p.project_name} subtitle={`${p.project_code||`Project #${p.id}`} · ${p.progress||0}% complete`} right={<PMBadge value={p.status}/>} />)}{!projects.length&&<PMEmpty message="No projects are assigned to your account yet."/>}</PMCard>
  <PMCard><PMRow title="Allocate Project Leads" subtitle="Assign or change the lead for a project" icon="git-branch-outline" onPress={()=>router.push('/(project-manager)/(tabs)/allocation' as any)}/><PMRow title="Budget & Timeline" subtitle="Review project financials and deadlines" icon="calendar-outline" onPress={()=>router.push('/(project-manager)/budget' as any)}/></PMCard>
 </PMPage>;
}
