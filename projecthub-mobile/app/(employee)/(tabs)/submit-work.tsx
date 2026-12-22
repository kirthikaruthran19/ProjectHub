import React,{useCallback,useState} from 'react';
import { Alert,Platform,Text } from 'react-native';
import { useFocusEffect,useRouter } from 'expo-router';
import { EPage,EHeader,ECard,EInput,EButton,ESection,ELoading,EError,EEmpty,ERow } from '../../../components/employee/EmployeeUI';
import { employeeApi,normalizeList } from '../../../services/employeeDashboardService';
import { createSubmission,submitSubmission } from '../../../services/submissionService';
function notify(t:string,m:string){if(Platform.OS==='web')window.alert(`${t}\n\n${m}`);else Alert.alert(t,m);}
export default function SubmitWork(){
 const router=useRouter();const [tasks,setTasks]=useState<any[]>([]),[task,setTask]=useState<any>(null),[title,setTitle]=useState(''),[description,setDescription]=useState(''),[loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState('');
 const load=useCallback(async()=>{setLoading(true);try{setTasks(normalizeList(await employeeApi.getTasks()).filter((t:any)=>t.status!=='CANCELLED'));}catch(e:any){setError(e.message||'Unable to load assigned tasks')}finally{setLoading(false)}},[]);
 useFocusEffect(useCallback(()=>{load()},[load]));
 const save=async(send:boolean)=>{if(!task){notify('Select a task','Choose the task this work belongs to.');return;}if(title.trim().length<3||description.trim().length<10){notify('More details needed','Enter a title (at least 3 characters) and description (at least 10 characters).');return;}setSaving(true);try{const draft:any=await createSubmission({task:Number(task.id),submission_title:title.trim(),description:description.trim()});if(send){await submitSubmission(draft.id);notify('Submitted','Your work has been sent for review.');}else notify('Draft saved','Your work has been saved as a draft.');router.back();}catch(e:any){notify('Unable to save',e.message||'Please try again.')}finally{setSaving(false)}};
 return <EPage><EHeader title="Submit Work" subtitle="Choose an assigned task and describe your completed work." back/>
 {loading?<ELoading/>:!!error?<EError message={error} retry={load}/>:<>
 <ESection title="1. Select assigned task"/>
 <ECard>{tasks.map(t=><ERow key={t.id} title={t.title} subtitle={`${t.task_code} · ${t.project_name||'Project'}`} icon="checkbox-outline" right={<Text onPress={()=>setTask(t)} style={{color:task?.id===t.id?'#159A73':'#356AE6',fontWeight:'900',fontSize:11}}>{task?.id===t.id?'SELECTED':'SELECT'}</Text>} onPress={()=>setTask(t)}/>)}{!tasks.length&&<EEmpty message="No assigned tasks available."/>}</ECard>
 {!!task&&<ECard><Text style={{fontSize:12,fontWeight:'900',color:'#10264A'}}>Selected: {task.title}</Text></ECard>}
 <ESection title="2. Work details"/><EInput value={title} onChangeText={setTitle} placeholder="Submission title"/><EInput value={description} onChangeText={setDescription} placeholder="Describe completed work, outcome and notes" multiline textAlignVertical="top" style={{minHeight:120,paddingTop:12}}/>
 <EButton title={saving?'Saving…':'Save as draft'} secondary disabled={saving} onPress={()=>save(false)}/><EButton title={saving?'Submitting…':'Submit for review'} icon="send-outline" disabled={saving} onPress={()=>save(true)}/>
 </>}
 </EPage>;
}
