import React,{useCallback,useState} from 'react';
import { Text,View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { PMPage,PMHeader,PMCard,PMStat,PMSection,PMLoading,PMError,PMEmpty,money } from '../../../components/project-manager/ProjectManagerUI';
import { pmApi,listOf } from '../../../services/projectManagerService';

export default function ManagerReports(){
 const [projects,setProjects]=useState<any[]>([]),[tasks,setTasks]=useState<any[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const load=useCallback(async()=>{setLoading(true);try{const [p,t]=await Promise.all([pmApi.getProjects(),pmApi.getTasks()]);setProjects(listOf(p));setTasks(listOf(t));setError('')}catch(e:any){setError(e.message||'Unable to generate reports')}finally{setLoading(false)}},[]);
 useFocusEffect(useCallback(()=>{load()},[load]));
 const totalBudget=projects.reduce((s,p)=>s+Number(p.budget||0),0),avg=projects.length?Math.round(projects.reduce((s,p)=>s+Number(p.progress||0),0)/projects.length):0;
 const completed=projects.filter(p=>p.status==='COMPLETED').length,active=projects.filter(p=>p.status==='ACTIVE').length;
 const overdue=projects.filter(p=>p.end_date&&new Date(p.end_date)<new Date()&&!['COMPLETED','CANCELLED'].includes(p.status)).length;
 const taskDone=tasks.filter(t=>t.status==='COMPLETED').length;
 if(loading)return <PMPage><PMHeader title="Reports"/><PMLoading/></PMPage>;
 return <PMPage><PMHeader title="Reports" subtitle="Portfolio delivery and performance summary."/>{!!error&&<PMError message={error} retry={load}/>}<PMSection title="Portfolio KPIs"/><View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',gap:10}}><PMStat title="Projects" value={projects.length} icon="briefcase-outline"/><PMStat title="Active" value={active} icon="pulse-outline" tone="green"/><PMStat title="Completed" value={completed} icon="checkmark-done-outline" tone="purple"/><PMStat title="Overdue" value={overdue} icon="alert-circle-outline" tone="amber"/></View>
 <PMCard><Text style={{fontSize:11,color:'#71819B',fontWeight:'800'}}>TOTAL APPROVED PROJECT BUDGET</Text><Text style={{fontSize:27,color:'#10264A',fontWeight:'900',marginTop:6}}>{money(totalBudget)}</Text><Text style={{fontSize:11,color:'#71819B',marginTop:4}}>Sum of budgets across projects visible to this account.</Text></PMCard>
 <PMCard><Text style={{fontSize:11,color:'#71819B',fontWeight:'800'}}>AVERAGE PROJECT PROGRESS</Text><Text style={{fontSize:27,color:'#356AE6',fontWeight:'900',marginTop:6}}>{avg}%</Text><View style={{height:8,backgroundColor:'#EAF0F8',borderRadius:8,overflow:'hidden',marginTop:10}}><View style={{height:8,width:`${avg}%`,backgroundColor:'#356AE6'}}/></View></PMCard>
 <PMCard><Text style={{fontSize:11,color:'#71819B',fontWeight:'800'}}>TASK DELIVERY</Text><Text style={{fontSize:24,color:'#10264A',fontWeight:'900',marginTop:6}}>{taskDone} / {tasks.length}</Text><Text style={{fontSize:11,color:'#71819B',marginTop:4}}>Completed tasks from the tasks API response.</Text></PMCard>
 <PMSection title="Project performance"/><PMCard>{projects.map(p=><View key={p.id} style={{paddingVertical:10,borderBottomWidth:1,borderBottomColor:'#EEF2F8'}}><View style={{flexDirection:'row',justifyContent:'space-between',gap:8}}><Text style={{fontWeight:'800',color:'#10264A',flex:1}}>{p.project_name}</Text><Text style={{fontWeight:'900',color:'#356AE6'}}>{p.progress||0}%</Text></View><View style={{height:6,backgroundColor:'#EAF0F8',borderRadius:8,overflow:'hidden',marginTop:8}}><View style={{height:6,width:`${Math.max(0,Math.min(100,Number(p.progress)||0))}%`,backgroundColor:'#356AE6'}}/></View></View>)}{!projects.length&&<PMEmpty message="No project data available to report."/>}</PMCard>
 </PMPage>;
}
