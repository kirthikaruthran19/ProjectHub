import React,{useCallback,useState} from 'react';
import { Alert,Platform,Text,View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { EPage,EHeader,ECard,ERow,EBadge,EButton,EInput,ESection,ELoading,EError,EEmpty,eDate } from '../../../../components/employee/EmployeeUI';
import { employeeApi,normalizeList, type TimeEntry } from '../../../../services/employeeDashboardService';
function notify(t:string,m:string){if(Platform.OS==='web')window.alert(`${t}\n\n${m}`);else Alert.alert(t,m);}
const today=()=>new Date().toISOString().slice(0,10);
export default function EmployeeTimesheets(){
 const [items,setItems]=useState<TimeEntry[]>([]),[projects,setProjects]=useState<any[]>([]),[loading,setLoading]=useState(true),[saving,setSaving]=useState(false);
 const [date,setDate]=useState(today()),[hours,setHours]=useState('1'),[description,setDescription]=useState(''),[project,setProject]=useState<any>(null),[error,setError]=useState('');
 const load=useCallback(async()=>{setLoading(true);try{const [t,p]=await Promise.all([employeeApi.getTimesheets(),employeeApi.getProjects()]);setItems(normalizeList(t));setProjects(normalizeList(p));setError('')}catch(e:any){setError(e.message||'Unable to load timesheets')}finally{setLoading(false)}},[]);
 useFocusEffect(useCallback(()=>{load()},[load]));
 const save=async()=>{const h=Number(hours);if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number.isNaN(Date.parse(date))){notify('Invalid date','Use YYYY-MM-DD format.');return;}if(!Number.isFinite(h)||h<=0||h>24){notify('Invalid hours','Enter hours greater than 0 and no more than 24.');return;}if(description.trim().length<4){notify('Description required','Describe the work completed.');return;}setSaving(true);try{await employeeApi.createTimesheet({work_date:date,project:project?.id||null,hours:h,description:description.trim()});setDescription('');setHours('1');notify('Time saved','Your timesheet entry was saved as a draft.');await load()}catch(e:any){notify('Unable to save',e.message||'Please try again.')}finally{setSaving(false)}};
 const submit=async(id:number)=>{try{await employeeApi.submitTimesheet(id);await load();notify('Submitted','Timesheet entry sent for review.')}catch(e:any){notify('Unable to submit',e.message||'Please try again.')}};
 const remove=async(id:number)=>{try{await employeeApi.deleteTimesheet(id);await load()}catch(e:any){notify('Unable to delete',e.message||'Only draft entries can be deleted.')}};
 return <EPage><EHeader title="Timesheets" subtitle="Record the hours you spend on assigned work." back/>
 {!!error&&<EError message={error} retry={load}/>}
 <ESection title="Add time entry"/>
 <ECard>
  <Text style={{fontSize:11,fontWeight:'800',color:'#10264A'}}>Work date (YYYY-MM-DD)</Text><EInput value={date} onChangeText={setDate} placeholder="2026-12-18"/>
  <Text style={{fontSize:11,fontWeight:'800',color:'#10264A',marginTop:10}}>Hours worked</Text><EInput value={hours} onChangeText={setHours} keyboardType="decimal-pad" placeholder="e.g. 2.5"/>
  <Text style={{fontSize:11,fontWeight:'800',color:'#10264A',marginTop:10}}>Project (optional)</Text>
  <View style={{flexDirection:'row',flexWrap:'wrap',gap:6,marginTop:7}}>{projects.map(p=><Text key={p.id} onPress={()=>setProject(project?.id===p.id?null:p)} style={{padding:8,borderRadius:10,backgroundColor:project?.id===p.id?'#356AE6':'#EDF4FF',color:project?.id===p.id?'white':'#356AE6',fontSize:10,fontWeight:'800'}}>{p.project_name}</Text>)}</View>
  <EInput value={description} onChangeText={setDescription} placeholder="What work did you complete?" multiline textAlignVertical="top" style={{minHeight:90,paddingTop:12}}/>
  <EButton title={saving?'Saving…':'Save time entry'} icon="save-outline" disabled={saving} onPress={save}/>
 </ECard>
 <ESection title="My time entries"/>
 {loading?<ELoading/>:<ECard>{items.map(t=><View key={t.id} style={{paddingVertical:10,borderBottomWidth:1,borderBottomColor:'#EEF2F8'}}>
  <View style={{flexDirection:'row',justifyContent:'space-between',gap:8}}><Text style={{fontSize:13,fontWeight:'900',color:'#10264A'}}>{t.hours} hours · {eDate(t.work_date)}</Text><EBadge value={t.status}/></View>
  <Text style={{fontSize:11,color:'#71819B',marginTop:5}}>{t.project_name||'General work'}{t.task_title?` · ${t.task_title}`:''}</Text>
  <Text style={{fontSize:12,color:'#71819B',marginTop:5}}>{t.description}</Text>
  {t.status==='DRAFT'&&<View style={{flexDirection:'row',gap:8}}><View style={{flex:1}}><EButton title="Submit" icon="send-outline" onPress={()=>submit(t.id)}/></View><View style={{flex:1}}><EButton title="Delete" secondary onPress={()=>remove(t.id)}/></View></View>}
 </View>)}{!items.length&&<EEmpty message="No timesheet entries yet. Add your first work log above."/>}</ECard>}
 </EPage>;
}
