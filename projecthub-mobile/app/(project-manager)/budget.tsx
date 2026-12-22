import React,{useCallback,useState} from 'react';
import { Alert,Platform,Text,View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { PMPage,PMHeader,PMCard,PMInput,PMButton,PMBadge,PMLoading,PMError,PMEmpty,PMSection,money,dateLabel } from '../../components/project-manager/ProjectManagerUI';
import { pmApi,listOf } from '../../services/projectManagerService';

function notify(t:string,m:string){if(Platform.OS==='web')window.alert(`${t}\n\n${m}`);else Alert.alert(t,m);}
export default function BudgetTimeline(){
 const [items,setItems]=useState<any[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[editing,setEditing]=useState<any>(null),[saving,setSaving]=useState(false);
 const load=useCallback(async()=>{setLoading(true);try{setItems(listOf(await pmApi.getProjects()));setError('')}catch(e:any){setError(e.message||'Unable to load project financials')}finally{setLoading(false)}},[]);
 useFocusEffect(useCallback(()=>{load()},[load]));
 const save=async()=>{if(!editing)return;if(!editing.budget||Number(editing.budget)<0){notify('Invalid budget','Enter a valid non-negative project budget.');return;}if(!editing.end_date){notify('Missing deadline','Enter the project end date in YYYY-MM-DD format.');return;}setSaving(true);try{await pmApi.updateProject(Number(editing.id),{budget:editing.budget,end_date:editing.end_date});notify('Saved','Budget and timeline updated.');setEditing(null);await load()}catch(e:any){notify('Update failed',e.message||'Unable to update project')}finally{setSaving(false)}};
 if(loading)return <PMPage><PMHeader showBack title="Budget & Timeline"/><PMLoading/></PMPage>;
 return <PMPage><PMHeader showBack title="Budget & Timeline" subtitle="Review and update budgets and delivery deadlines."/>{!!error&&<PMError message={error} retry={load}/>}<PMSection title="Project financial overview"/>{items.map(p=><PMCard key={p.id}>
 <View style={{flexDirection:'row',justifyContent:'space-between',gap:8}}><Text style={{fontSize:14,fontWeight:'900',color:'#10264A',flex:1}}>{p.project_name}</Text><PMBadge value={p.status}/></View>
 <Text style={{fontSize:12,color:'#71819B',marginTop:8}}>Budget: <Text style={{fontWeight:'900',color:'#172B4D'}}>{money(p.budget)}</Text></Text><Text style={{fontSize:12,color:'#71819B',marginTop:5}}>Timeline: {dateLabel(p.start_date)} â€“ {dateLabel(p.end_date)}</Text><View style={{height:7,backgroundColor:'#EAF0F8',borderRadius:8,marginTop:12,overflow:'hidden'}}><View style={{height:7,width:`${Math.max(0,Math.min(100,Number(p.progress)||0))}%`,backgroundColor:'#356AE6'}}/></View><Text style={{fontSize:10,color:'#71819B',marginTop:5}}>{p.progress||0}% progress</Text>
 {editing?.id===p.id?<View style={{marginTop:10}}><Text style={{fontSize:11,fontWeight:'800',color:'#10264A'}}>Budget (INR)</Text><PMInput value={String(editing.budget)} keyboardType="decimal-pad" onChangeText={v=>setEditing({...editing,budget:v})}/><Text style={{fontSize:11,fontWeight:'800',color:'#10264A',marginTop:8}}>End date (YYYY-MM-DD)</Text><PMInput value={editing.end_date||''} placeholder="2027-03-31" onChangeText={v=>setEditing({...editing,end_date:v})}/><PMButton title={saving?'Savingâ€¦':'Save changes'} onPress={save} disabled={saving}/><PMButton title="Cancel" onPress={()=>setEditing(null)} secondary/></View>:<PMButton title="Edit budget & deadline" icon="create-outline" secondary onPress={()=>setEditing({...p,budget:String(p.budget??0),end_date:p.end_date||''})}/>}
 </PMCard>)}{!items.length&&<PMEmpty message="No projects available."/>}</PMPage>;
}

