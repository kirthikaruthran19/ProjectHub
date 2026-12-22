import React,{useCallback,useState} from 'react';
import { Alert,Platform,Text,View } from 'react-native';
import { useFocusEffect,useRouter } from 'expo-router';
import { EPage,EHeader,ECard,ERow,EBadge,EButton,ELoading,EError,EEmpty,ESection,eDate } from '../../../components/employee/EmployeeUI';
import { employeeApi,normalizeList } from '../../../services/employeeDashboardService';
function notify(t:string,m:string){if(Platform.OS==='web')window.alert(`${t}\n\n${m}`);else Alert.alert(t,m);}
export default function EmployeeSubmissions(){
 const router=useRouter();const [items,setItems]=useState<any[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const load=useCallback(async()=>{setLoading(true);try{setItems(normalizeList(await employeeApi.getSubmissions()));setError('')}catch(e:any){setError(e.message||'Unable to load submissions')}finally{setLoading(false)}},[]);
 useFocusEffect(useCallback(()=>{load()},[load]));
 return <EPage><EHeader title="Work Submissions" subtitle="Create work records and track review decisions." right={<Text onPress={()=>router.push('/(employee)/(tabs)/submit-work' as any)} style={{color:'#356AE6',fontSize:12,fontWeight:'900'}}>+ New</Text>}/>
 <EButton title="Create work submission" icon="cloud-upload-outline" onPress={()=>router.push('/(employee)/(tabs)/submit-work' as any)}/>
 <ESection title={`${items.length} submissions`}/>{loading?<ELoading/>:!!error?<EError message={error} retry={load}/>:<ECard>{items.map(s=><ERow key={s.id} title={s.submission_title} subtitle={`${s.task_title||'Task'} · ${eDate((s.submitted_at||s.created_at||'').slice(0,10))}`} icon="document-text-outline" right={<EBadge value={s.status}/>}/>)}{!items.length&&<EEmpty message="You have not created any submissions yet."/>}</ECard>}</EPage>;
}
