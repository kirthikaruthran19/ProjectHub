import React,{useCallback,useState} from 'react';
import { Alert,Platform,View,Text } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { EPage,EHeader,ECard,ERow,EBadge,EButton,ELoading,EError,EEmpty,ESection,eDate } from '../../../components/employee/EmployeeUI';
import { employeeApi,normalizeList } from '../../../services/employeeDashboardService';
function notify(t:string,m:string){if(Platform.OS==='web')window.alert(`${t}\n\n${m}`);else Alert.alert(t,m);}
export default function EmployeeTasks(){
 const [items,setItems]=useState<any[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[busy,setBusy]=useState<number|null>(null),[filter,setFilter]=useState('ALL');
 const load=useCallback(async()=>{setLoading(true);try{setItems(normalizeList(await employeeApi.getTasks()));setError('')}catch(e:any){setError(e.message||'Unable to load tasks')}finally{setLoading(false)}},[]);
 useFocusEffect(useCallback(()=>{load()},[load]));
 const update=async(id:number,progress:number)=>{setBusy(id);try{await employeeApi.updateTaskProgress(id,progress);await load()}catch(e:any){notify('Update failed',e.message||'Unable to update task progress')}finally{setBusy(null)}};
 const filtered=items.filter(t=>filter==='ALL'||t.status===filter);
 return <EPage><EHeader title="My Tasks" subtitle="Track assigned work and update your progress."/>
 <View style={{flexDirection:'row',flexWrap:'wrap',gap:7}}>{['ALL','TODO','IN_PROGRESS','BLOCKED','COMPLETED'].map(x=><Text key={x} onPress={()=>setFilter(x)} style={{overflow:'hidden',borderRadius:18,paddingHorizontal:11,paddingVertical:8,backgroundColor:filter===x?'#356AE6':'#EDF4FF',color:filter===x?'#FFFFFF':'#356AE6',fontSize:10,fontWeight:'800'}}>{x.replace('_',' ')}</Text>)}</View>
 <ESection title={`${filtered.length} tasks`}/>{loading?<ELoading/>:!!error?<EError message={error} retry={load}/>:filtered.map(t=><ECard key={t.id}>
  <View style={{flexDirection:'row',justifyContent:'space-between',gap:8}}><Text style={{flex:1,fontSize:14,fontWeight:'900',color:'#10264A'}}>{t.title}</Text><EBadge value={t.status}/></View>
  <Text style={{fontSize:11,color:'#71819B',marginTop:5}}>{t.task_code} · {t.project_name||'Project'} · Due {eDate(t.due_date)}</Text>
  {!!t.description&&<Text style={{fontSize:12,color:'#71819B',lineHeight:18,marginTop:8}}>{t.description}</Text>}
  <View style={{height:7,backgroundColor:'#EAF0F8',borderRadius:8,marginTop:12,overflow:'hidden'}}><View style={{height:7,width:`${Math.max(0,Math.min(100,Number(t.progress)||0))}%`,backgroundColor:'#356AE6'}}/></View>
  <Text style={{fontSize:11,color:'#71819B',marginTop:5}}>{t.progress||0}% complete · {t.priority||'MEDIUM'} priority</Text>
  {t.status!=='COMPLETED'&&t.status!=='CANCELLED'&&<View style={{flexDirection:'row',flexWrap:'wrap',gap:6,marginTop:8}}>{[25,50,75].map(v=><View key={v} style={{flex:1,minWidth:55}}><EButton title={`${v}%`} secondary disabled={busy===t.id} onPress={()=>update(t.id,v)}/></View>)}</View>}
  {t.status!=='IN_REVIEW'&&t.status!=='COMPLETED'&&t.status!=='CANCELLED'&&<EButton title="Mark ready for review" secondary icon="checkmark-circle-outline" disabled={busy===t.id} onPress={async()=>{setBusy(t.id);try{await employeeApi.updateTaskStatus(t.id,'IN_REVIEW');await load()}catch(e:any){notify('Update failed',e.message||'Unable to update task')}finally{setBusy(null)}}}/>}
  {busy===t.id&&<Text style={{fontSize:11,color:'#71819B',marginTop:5}}>Saving progress…</Text>}
 </ECard>)}{!loading&&!error&&!filtered.length&&<EEmpty message="No tasks found for this filter."/>}</EPage>;
}
