import React,{useCallback,useState} from 'react';
import { Text,View,RefreshControl } from 'react-native';
import { useFocusEffect,useRouter } from 'expo-router';
import { EPage,EHeader,ECard,EStat,ERow,ESection,ELoading,EError,EEmpty,EBadge,eDate } from '../../../components/employee/EmployeeUI';
import { employeeApi,getEmployeeUser,normalizeList } from '../../../services/employeeDashboardService';

export default function EmployeeDashboard(){
 const router=useRouter();
 const [user,setUser]=useState<any>(null),[projects,setProjects]=useState<any[]>([]),[tasks,setTasks]=useState<any[]>([]),[subs,setSubs]=useState<any[]>([]),[unread,setUnread]=useState(0),[loading,setLoading]=useState(true),[refreshing,setRefreshing]=useState(false),[error,setError]=useState('');
 const load=useCallback(async(refresh=false)=>{
  refresh?setRefreshing(true):setLoading(true);setError('');
  try{
   const [u,p,t,s,n]=await Promise.all([getEmployeeUser(),employeeApi.getProjects(),employeeApi.getTasks(),employeeApi.getSubmissions(),employeeApi.getNotifications()]);
   setUser(u);setProjects(normalizeList(p));setTasks(normalizeList(t));setSubs(normalizeList(s));
   const notices=normalizeList(n);setUnread(notices.filter((x:any)=>!x.is_read).length);
  }catch(e:any){setError(e?.message||'Unable to load your dashboard.');}
  finally{setLoading(false);setRefreshing(false);}
 },[]);
 useFocusEffect(useCallback(()=>{load()},[load]));
 const pending=tasks.filter(x=>!['COMPLETED','CANCELLED'].includes(x.status));
 const overdue=pending.filter(x=>x.due_date&&new Date(x.due_date+'T23:59:59')<new Date()).length;
 const name=user?.first_name||user?.full_name?.split(' ')[0]||user?.username||'there';
 if(loading)return <EPage><EHeader title="My Workspace"/><ELoading/></EPage>;
 return <EPage>
  <EHeader title="My Workspace" subtitle={`Welcome back, ${name}. Here's your work overview.`} right={<Text style={{fontSize:11,color:'#71819B'}}>{new Date().toLocaleDateString('en-IN',{day:'2-digit',month:'short'})}</Text>}/>
  {!!error&&<EError message={error} retry={()=>load()}/>}
  <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',gap:10}}>
   <EStat title="Assigned Tasks" value={tasks.length} icon="checkbox-outline"/>
   <EStat title="In Progress" value={tasks.filter(x=>x.status==='IN_PROGRESS').length} icon="time-outline" tone="purple"/>
   <EStat title="My Projects" value={projects.length} icon="briefcase-outline" tone="green"/>
   <EStat title="Overdue Tasks" value={overdue} icon="alert-circle-outline" tone="amber"/>
  </View>
  <ECard><View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}><Text style={{fontSize:14,fontWeight:'900',color:'#10264A'}}>Your work at a glance</Text><EBadge value={unread?`${unread} NEW`:'UP TO DATE'}/></View><Text style={{fontSize:12,color:'#71819B',lineHeight:19,marginTop:8}}>{pending.length} active tasks · {subs.length} work submissions · {unread} unread notifications.</Text></ECard>
  <ESection title="Quick actions"/>
  <ECard>
   <ERow title="View my tasks" subtitle="Update progress and task status" icon="checkbox-outline" onPress={()=>router.push('/(employee)/(tabs)/tasks' as any)}/>
   <ERow title="Submit completed work" subtitle="Create a work submission for review" icon="cloud-upload-outline" onPress={()=>router.push('/(employee)/(tabs)/submissions' as any)}/>
   <ERow title="Log working hours" subtitle="Record time spent on your tasks" icon="time-outline" onPress={()=>router.push('/(employee)/(tabs)/more/timesheets' as any)}/>
  </ECard>
  <ESection title="Upcoming tasks" action="View all" onAction={()=>router.push('/(employee)/(tabs)/tasks' as any)}/>
  <ECard>{pending.slice(0,4).map(t=><ERow key={t.id} title={t.title} subtitle={`${t.project_name||'Project'} · Due ${eDate(t.due_date)}`} icon="clipboard-outline" right={<EBadge value={t.status}/>}/>)}{!pending.length&&<EEmpty message="No active tasks assigned yet."/>}</ECard>
  <ESection title="My projects" action="View all" onAction={()=>router.push('/(employee)/(tabs)/projects' as any)}/>
  <ECard>{projects.slice(0,3).map(p=><ERow key={p.id} title={p.project_name} subtitle={`${p.project_code} · ${p.progress||0}% complete`} icon="briefcase-outline" right={<EBadge value={p.status}/>}/>)}{!projects.length&&<EEmpty message="Your assigned projects will appear here."/>}</ECard>
 </EPage>;
}
